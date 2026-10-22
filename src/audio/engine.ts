import { ProceduralReverb, ReverbPresetName } from './reverb';
import { Sampler } from './sampler';
import { MIN_MIDI, TOTAL_KEYS } from '../config';

export interface SoundSettingsState {
  masterVolume: number;
  reverbPreset: ReverbPresetName;
  roomMix: number;
  brightnessDb: number;
  warmthDb: number;
  stereoWidth: number;
  dynamicsExponent: number;
  releaseMultiplier: number;
  sympatheticResonance: number;
  pedalDepth: number;
  humanise: boolean;
  mechanics: boolean;
  tuningA4: number;
  transpose: number;
  octave: number;
}

export type AudioEventListener = (type: 'noteOn' | 'noteOff' | 'pedal' | 'state', data: unknown) => void;

/**
 * Master Audio Engine Singleton.
 * Hosts the complete DSP graph:
 * pianoBus -> HighPass 28Hz -> LowShelf 110Hz -> Peaking 280Hz -> Peaking 3.2kHz ->
 * HighShelf 9kHz -> Glue Compressor -> Mid/Side Stereo Stage -> Dry/Reverb -> Master Gain -> Limiter -> Analyser
 */
export class AudioEngine {
  private static instance: AudioEngine | null = null;

  public ctx: AudioContext | null = null;
  public sampler: Sampler | null = null;
  public reverb: ProceduralReverb | null = null;

  // Signal chain nodes
  private pianoBus!: GainNode;
  private hp28!: BiquadFilterNode;
  private lowShelf110!: BiquadFilterNode;
  private peak280!: BiquadFilterNode;
  private peak3200!: BiquadFilterNode;
  private highShelf9k!: BiquadFilterNode;
  private glueCompressor!: DynamicsCompressorNode;

  // Mid/Side width processing nodes
  private msSplitter!: ChannelSplitterNode;
  private midGainL!: GainNode;
  private midGainR!: GainNode;
  private midSum!: GainNode;
  private sideGainL!: GainNode;
  private sideGainR!: GainNode;
  private sideSum!: GainNode;
  private sideWidthGain!: GainNode;
  private msOutL!: GainNode;
  private msOutR!: GainNode;
  private msMerger!: ChannelMergerNode;

  // Reverb send and master nodes
  private reverbSendHP!: BiquadFilterNode;
  private reverbSendLP!: BiquadFilterNode;
  private reverbSendGain!: GainNode;
  private reverbWetGain!: GainNode;
  private masterGain!: GainNode;
  private limiterCompressor!: DynamicsCompressorNode;
  public analyser!: AnalyserNode;

  // Visualizer data structures (pre-allocated)
  public readonly perKeyVelocities = new Uint8Array(TOTAL_KEYS);
  public readonly analyserFreqData = new Uint8Array(1024);
  public readonly analyserTimeData = new Uint8Array(1024);

  private listeners = new Set<AudioEventListener>();
  private isUnlocked = false;

  private constructor() {
    // Lazy AudioContext initialization on user gesture
  }

  public static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  public async unlock(): Promise<boolean> {
    if (this.isUnlocked && this.ctx && this.ctx.state === 'running') {
      return true;
    }

    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtxClass({ latencyHint: 'interactive' });
        this.buildDSPFibre();
      }

      if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
        await this.ctx.resume();
      }

      // 1-sample silent buffer to wake low-power audio hardware
      const silentBuffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const silentSource = this.ctx.createBufferSource();
      silentSource.buffer = silentBuffer;
      silentSource.connect(this.ctx.destination);
      silentSource.start(0);

      this.isUnlocked = true;
      this.emit('state', { unlocked: true, state: this.ctx.state });
      return true;
    } catch {
      return false;
    }
  }

  private buildDSPFibre(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;

    this.pianoBus = ctx.createGain();

    // 1. HighPass 28 Hz (Q 0.7) - removes pitch-shift sub rumble
    this.hp28 = ctx.createBiquadFilter();
    this.hp28.type = 'highpass';
    this.hp28.frequency.setValueAtTime(28, ctx.currentTime);
    this.hp28.Q.setValueAtTime(0.7, ctx.currentTime);

    // 2. LowShelf 110 Hz (+1.0 dB baseline, Warmth knob -6..+6 dB)
    this.lowShelf110 = ctx.createBiquadFilter();
    this.lowShelf110.type = 'lowshelf';
    this.lowShelf110.frequency.setValueAtTime(110, ctx.currentTime);
    this.lowShelf110.gain.setValueAtTime(1.0, ctx.currentTime);

    // 3. Peaking 280 Hz (-1.5 dB, Q 0.9; de-mud)
    this.peak280 = ctx.createBiquadFilter();
    this.peak280.type = 'peaking';
    this.peak280.frequency.setValueAtTime(280, ctx.currentTime);
    this.peak280.Q.setValueAtTime(0.9, ctx.currentTime);
    this.peak280.gain.setValueAtTime(-1.5, ctx.currentTime);

    // 4. Peaking 3.2 kHz (+1.0 dB, Q 0.8; presence)
    this.peak3200 = ctx.createBiquadFilter();
    this.peak3200.type = 'peaking';
    this.peak3200.frequency.setValueAtTime(3200, ctx.currentTime);
    this.peak3200.Q.setValueAtTime(0.8, ctx.currentTime);
    this.peak3200.gain.setValueAtTime(1.0, ctx.currentTime);

    // 5. HighShelf 9 kHz (+1.5 dB baseline, Brightness knob -6..+6 dB)
    this.highShelf9k = ctx.createBiquadFilter();
    this.highShelf9k.type = 'highshelf';
    this.highShelf9k.frequency.setValueAtTime(9000, ctx.currentTime);
    this.highShelf9k.gain.setValueAtTime(1.5, ctx.currentTime);

    // 6. Glue Dynamics Compressor (threshold -20, knee 18, ratio 2.2, attack 0.012, release 0.25)
    this.glueCompressor = ctx.createDynamicsCompressor();
    this.glueCompressor.threshold.setValueAtTime(-20, ctx.currentTime);
    this.glueCompressor.knee.setValueAtTime(18, ctx.currentTime);
    this.glueCompressor.ratio.setValueAtTime(2.2, ctx.currentTime);
    this.glueCompressor.attack.setValueAtTime(0.012, ctx.currentTime);
    this.glueCompressor.release.setValueAtTime(0.25, ctx.currentTime);

    // 7. Mid/Side Stereo Width Stage:
    // Split stereo: M = (L+R)/2, S = (L-R)/2. S *= width. L' = M + S, R' = M - S.
    this.msSplitter = ctx.createChannelSplitter(2);
    this.midSum = ctx.createGain();
    this.midGainL = ctx.createGain();
    this.midGainL.gain.value = 0.5;
    this.midGainR = ctx.createGain();
    this.midGainR.gain.value = 0.5;

    this.sideSum = ctx.createGain();
    this.sideGainL = ctx.createGain();
    this.sideGainL.gain.value = 0.5;
    this.sideGainR = ctx.createGain();
    this.sideGainR.gain.value = -0.5;

    this.sideWidthGain = ctx.createGain();
    this.sideWidthGain.gain.value = 1.1; // Default 1.1 width

    this.msOutL = ctx.createGain();
    this.msOutR = ctx.createGain();
    const invSideR = ctx.createGain();
    invSideR.gain.value = -1.0;

    this.msMerger = ctx.createChannelMerger(2);

    // Connect M/S network
    this.msSplitter.connect(this.midGainL, 0);
    this.msSplitter.connect(this.midGainR, 1);
    this.midGainL.connect(this.midSum);
    this.midGainR.connect(this.midSum);

    this.msSplitter.connect(this.sideGainL, 0);
    this.msSplitter.connect(this.sideGainR, 1);
    this.sideGainL.connect(this.sideSum);
    this.sideGainR.connect(this.sideSum);
    this.sideSum.connect(this.sideWidthGain);

    // Recombine L = M + S, R = M - S
    this.midSum.connect(this.msOutL);
    this.sideWidthGain.connect(this.msOutL);

    this.midSum.connect(this.msOutR);
    this.sideWidthGain.connect(invSideR);
    invSideR.connect(this.msOutR);

    this.msOutL.connect(this.msMerger, 0, 0);
    this.msOutR.connect(this.msMerger, 0, 1);

    // 8. Reverb Send Chain: HP 180 Hz -> LP 9 kHz -> Convolver -> Wet Gain
    this.reverbSendHP = ctx.createBiquadFilter();
    this.reverbSendHP.type = 'highpass';
    this.reverbSendHP.frequency.setValueAtTime(180, ctx.currentTime);

    this.reverbSendLP = ctx.createBiquadFilter();
    this.reverbSendLP.type = 'lowpass';
    this.reverbSendLP.frequency.setValueAtTime(9000, ctx.currentTime);

    this.reverbSendGain = ctx.createGain();
    this.reverbSendGain.gain.setValueAtTime(1.0, ctx.currentTime);

    this.reverb = new ProceduralReverb(ctx);
    this.reverbWetGain = ctx.createGain();
    this.reverbWetGain.gain.setValueAtTime(0.18, ctx.currentTime);

    // 9. Master Gain, Limiter, and Analyser
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.8, ctx.currentTime);

    this.limiterCompressor = ctx.createDynamicsCompressor();
    this.limiterCompressor.threshold.setValueAtTime(-1.5, ctx.currentTime);
    this.limiterCompressor.knee.setValueAtTime(0, ctx.currentTime);
    this.limiterCompressor.ratio.setValueAtTime(20, ctx.currentTime);
    this.limiterCompressor.attack.setValueAtTime(0.001, ctx.currentTime);
    this.limiterCompressor.release.setValueAtTime(0.08, ctx.currentTime);

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.8;

    // Connect serial chain
    this.pianoBus.connect(this.hp28);
    this.hp28.connect(this.lowShelf110);
    this.lowShelf110.connect(this.peak280);
    this.peak280.connect(this.peak3200);
    this.peak3200.connect(this.highShelf9k);
    this.highShelf9k.connect(this.glueCompressor);
    this.glueCompressor.connect(this.msSplitter);

    // Split into DRY and REVERB SEND
    this.msMerger.connect(this.masterGain); // Dry path

    this.msMerger.connect(this.reverbSendHP);
    this.reverbSendHP.connect(this.reverbSendLP);
    this.reverbSendLP.connect(this.reverbSendGain);
    this.reverbSendGain.connect(this.reverb.input);
    this.reverb.output.connect(this.reverbWetGain);
    this.reverbWetGain.connect(this.masterGain);

    this.masterGain.connect(this.limiterCompressor);
    this.limiterCompressor.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Instantiate sampler wired to pianoBus
    this.sampler = new Sampler(ctx, this.pianoBus);
  }

  public noteOn(midi: number, velocity: number): number {
    if (!this.sampler || !this.ctx) return -1;
    if (this.ctx.state !== 'running') {
      this.ctx.resume();
    }

    const voiceId = this.sampler.noteOn(midi, velocity);
    if (voiceId !== -1) {
      const keyIndex = midi - MIN_MIDI;
      if (keyIndex >= 0 && keyIndex < TOTAL_KEYS) {
        this.perKeyVelocities[keyIndex] = velocity;
      }
      this.emit('noteOn', { midi, velocity, voiceId });
    }
    return voiceId;
  }

  public noteOff(voiceId: number, midi?: number): void {
    if (!this.sampler) return;
    this.sampler.noteOff(voiceId);
    if (midi !== undefined) {
      const keyIndex = midi - MIN_MIDI;
      if (keyIndex >= 0 && keyIndex < TOTAL_KEYS) {
        this.perKeyVelocities[keyIndex] = 0;
      }
    }
    this.emit('noteOff', { voiceId, midi });
  }

  public setSustain(down: boolean): void {
    if (!this.sampler) return;
    this.sampler.setSustain(down);
    // Pedal wash: raise reverb send by 1.5 dB * resonance when held
    if (this.ctx && this.reverbSendGain) {
      const targetGain = down ? 1.0 + 0.188 * this.sampler.resonanceAmount : 1.0;
      this.reverbSendGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
    }
    this.emit('pedal', { type: 'sustain', down });
  }

  public setSostenuto(down: boolean): void {
    if (!this.sampler) return;
    this.sampler.setSostenuto(down);
    this.emit('pedal', { type: 'sostenuto', down });
  }

  public setSoft(down: boolean): void {
    if (!this.sampler) return;
    this.sampler.setSoft(down);
    this.emit('pedal', { type: 'soft', down });
  }

  public panic(): void {
    if (!this.sampler) return;
    this.sampler.panic();
    this.perKeyVelocities.fill(0);
    this.emit('state', { panic: true });
  }

  public applySettings(settings: SoundSettingsState): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    this.masterGain.gain.setTargetAtTime(settings.masterVolume, now, 0.03);
    this.reverbWetGain.gain.setTargetAtTime(settings.roomMix, now, 0.03);
    this.lowShelf110.gain.setTargetAtTime(1.0 + settings.warmthDb, now, 0.03);
    this.highShelf9k.gain.setTargetAtTime(1.5 + settings.brightnessDb, now, 0.03);
    this.sideWidthGain.gain.setTargetAtTime(settings.stereoWidth, now, 0.03);

    if (this.reverb) {
      this.reverb.setPreset(settings.reverbPreset);
    }

    if (this.sampler) {
      this.sampler.tuningA4 = settings.tuningA4;
      this.sampler.dynamicsExp = settings.dynamicsExponent;
      this.sampler.releaseMultiplier = settings.releaseMultiplier;
      this.sampler.resonanceAmount = settings.sympatheticResonance;
      this.sampler.pedalDepth = settings.pedalDepth;
      this.sampler.humanise = settings.humanise;
      this.sampler.mechanics = settings.mechanics;
    }
  }

  public getSystemLatencyMs(): number {
    if (!this.ctx) return 0;
    const ctxAny = this.ctx as unknown as { outputLatency?: number };
    const base = this.ctx.baseLatency || 0;
    const out = ctxAny.outputLatency || 0;
    return Math.round((base + out) * 1000 * 10) / 10;
  }

  public subscribe(listener: AudioEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(type: 'noteOn' | 'noteOff' | 'pedal' | 'state', data: unknown): void {
    for (const listener of this.listeners) {
      listener(type, data);
    }
  }
}