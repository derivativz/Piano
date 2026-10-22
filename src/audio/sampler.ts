import { SAMPLES, SAMPLE_BASES, SampleDefinition, MIN_MIDI, MAX_MIDI } from '../config';
import { calcAmp, calcFilterCutoff, calcReleaseTau } from './dynamics';

export type VoiceState = 'down' | 'sustained' | 'released';

export interface ActiveVoice {
  readonly id: number;
  readonly midi: number;
  readonly velocity: number;
  readonly startTime: number;
  state: VoiceState;
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  readonly isGhost?: boolean;
}

export interface LoadedSample {
  readonly def: SampleDefinition;
  readonly buffer: AudioBuffer;
}

/**
 * Production Web Audio Sampler.
 * Handles parallel center-out streaming, pitch shifting, voice lifecycle,
 * steal priority, retrigger fade, sympathetic resonance, and pedals.
 */
export class Sampler {
  private readonly ctx: AudioContext;
  private readonly bus: GainNode;
  private readonly loadedSamples = new Map<number, AudioBuffer>();
  private activeVoices: ActiveVoice[] = [];
  private voiceIdCounter = 0;
  private loadedCount = 0;
  private isCenterReady = false;

  // Settings mirrors
  public tuningA4 = 440;
  public dynamicsExp = 1.7;
  public releaseMultiplier = 1.0;
  public resonanceAmount = 0.3;
  public pedalDepth = 1.0;
  public humanise = true;
  public mechanics = true;

  // Pedal state
  public isSustainDown = false;
  public isSostenutoDown = false;
  public isSoftDown = false;
  private sostenutoHeldVoiceIds = new Set<number>();

  // Event callbacks
  public onLoadProgress?: (loaded: number, total: number, readyForPlay: boolean) => void;
  public onVoiceCountChange?: (count: number) => void;

  constructor(ctx: AudioContext, bus: GainNode) {
    this.ctx = ctx;
    this.bus = bus;
  }

  public getLoadedCount(): number {
    return this.loadedCount;
  }

  public getTotalSampleCount(): number {
    return SAMPLES.length;
  }

  public isPlayable(): boolean {
    return this.isCenterReady;
  }

  /**
   * Sort samples centre-out from Middle C (MIDI 60) so central keys are ready instantly.
   */
  public async loadAllSamples(): Promise<void> {
    const centerMidi = 60;
    const sorted = [...SAMPLES].sort((a, b) => Math.abs(a.midi - centerMidi) - Math.abs(b.midi - centerMidi));

    let cache: Cache | null = null;
    try {
      if ('caches' in window) {
        cache = await caches.open('ivory-samples-v1');
      }
    } catch {
      cache = null;
    }

    const total = sorted.length;
    const loadPromises = sorted.map(async (def, index) => {
      const buffer = await this.fetchAndDecode(def.file, cache);
      if (buffer) {
        this.loadedSamples.set(def.midi, buffer);
        this.loadedCount++;
      }
      // First 9 central samples unlock early playability
      if (index === 8 || this.loadedCount >= 9) {
        this.isCenterReady = true;
      }
      this.onLoadProgress?.(this.loadedCount, total, this.isCenterReady);
    });

    await Promise.allSettled(loadPromises);
    this.isCenterReady = this.loadedSamples.size > 0;
    this.onLoadProgress?.(this.loadedCount, total, this.isCenterReady);
  }

  private async fetchAndDecode(filename: string, cache: Cache | null): Promise<AudioBuffer | null> {
    for (const base of SAMPLE_BASES) {
      const url = `${base}${filename}`;
      try {
        let response: Response | null = null;
        if (cache) {
          const cached = await cache.match(url);
          if (cached) response = cached;
        }
        if (!response) {
          const fetched = await fetch(url);
          if (!fetched.ok) continue;
          // Guard against Vite returning index.html 200 on missing local files
          const contentType = fetched.headers.get('content-type') || '';
          if (contentType.includes('text/html')) continue;
          if (cache) {
            try {
              await cache.put(url, fetched.clone());
            } catch {
              // Non-blocking cache error
            }
          }
          response = fetched;
        }

        const arrayBuffer = await response.arrayBuffer();
        return await this.ctx.decodeAudioData(arrayBuffer);
      } catch {
        // Fall through to next sample base
      }
    }
    return null;
  }

  /**
   * Finds nearest loaded sample buffer and returns its origin midi pitch.
   */
  private findNearestSample(midi: number): { buffer: AudioBuffer; sampleMidi: number } | null {
    if (this.loadedSamples.size === 0) return null;
    if (this.loadedSamples.has(midi)) {
      return { buffer: this.loadedSamples.get(midi)!, sampleMidi: midi };
    }

    let closestMidi = -1;
    let minDistance = Infinity;

    for (const loadedMidi of this.loadedSamples.keys()) {
      const dist = Math.abs(loadedMidi - midi);
      if (dist < minDistance) {
        minDistance = dist;
        closestMidi = loadedMidi;
      }
    }

    if (closestMidi === -1) return null;
    return { buffer: this.loadedSamples.get(closestMidi)!, sampleMidi: closestMidi };
  }

  /**
   * Instantaneous synchronous noteOn. Zero promises, zero allocations in the hot path.
   */
  public noteOn(midi: number, rawVelocity: number): number {
    if (midi < MIN_MIDI || midi > MAX_MIDI) return -1;

    const sample = this.findNearestSample(midi);
    if (!sample) return -1;

    // Apply humanisation if enabled: velocity ±3, detune ±0.8 cents
    let velocity = rawVelocity;
    let detuneCents = 0;
    if (this.humanise) {
      const vDelta = Math.floor(Math.random() * 7) - 3;
      velocity = Math.min(Math.max(velocity + vDelta, 1), 127);
      detuneCents = (Math.random() * 1.6 - 0.8);
    }

    // Soft pedal (una corda): -2 dB and mellower cutoff
    let ampScale = 1.0;
    let cutoffScale = 1.0;
    if (this.isSoftDown) {
      ampScale = 0.794; // -2 dB
      cutoffScale = 0.55;
    }

    // Re-trigger handling: fade out any actively sounding voice for the same pitch
    const existing = this.activeVoices.find((v) => v.midi === midi && v.state !== 'released');
    if (existing) {
      this.fadeAndStopVoice(existing, 0.05);
    }

    // Enforce polyphony cap (128 max)
    if (this.activeVoices.length >= 128) {
      this.stealVoice();
    }

    const now = this.ctx.currentTime;
    const voiceId = ++this.voiceIdCounter;

    // Playback rate calculation: 2^((midi - sampleMidi)/12) * (A4 / 440)
    const pitchRatio = Math.pow(2, (midi - sample.sampleMidi) / 12) * (this.tuningA4 / 440);

    const source = this.ctx.createBufferSource();
    source.buffer = sample.buffer;
    source.playbackRate.setValueAtTime(pitchRatio, now);
    if (detuneCents !== 0) {
      source.detune.setValueAtTime(detuneCents, now);
    }

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const cutoff = calcFilterCutoff(velocity, this.ctx.sampleRate) * cutoffScale;
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(0.5, now);

    const gain = this.ctx.createGain();
    const targetAmp = calcAmp(velocity, this.dynamicsExp) * ampScale;
    // 1.5ms linear ramp to prevent start clicks
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(targetAmp, now + 0.0015);

    // Node graph: source -> filter -> gain -> pianoBus
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus);

    source.start(now);

    const voice: ActiveVoice = {
      id: voiceId,
      midi,
      velocity,
      startTime: now,
      state: 'down',
      source,
      filter,
      gain,
    };

    source.onended = () => {
      this.cleanupVoice(voiceId);
    };

    this.activeVoices.push(voice);
    this.onVoiceCountChange?.(this.activeVoices.length);

    // Sympathetic resonance ghost notes while sustain or sostenuto is active
    if ((this.isSustainDown || this.isSostenutoDown) && this.resonanceAmount > 0.01) {
      if (this.activeVoices.length < 100) {
        this.triggerGhostVoice(midi + 12, velocity, this.resonanceAmount);
        this.triggerGhostVoice(midi + 19, velocity, this.resonanceAmount * 0.7);
      }
    }

    return voiceId;
  }

  /**
   * Ghost voices simulating harmonic string excitation.
   */
  private triggerGhostVoice(midi: number, parentVelocity: number, intensity: number): void {
    if (midi > 99) return;
    const sample = this.findNearestSample(midi);
    if (!sample) return;

    const now = this.ctx.currentTime;
    const voiceId = ++this.voiceIdCounter;
    const pitchRatio = Math.pow(2, (midi - sample.sampleMidi) / 12) * (this.tuningA4 / 440);

    const source = this.ctx.createBufferSource();
    source.buffer = sample.buffer;
    source.playbackRate.setValueAtTime(pitchRatio, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2500, now);
    filter.Q.setValueAtTime(0.5, now);

    const gain = this.ctx.createGain();
    // -32 dB base attenuation scaled by resonance
    const ghostAmp = calcAmp(parentVelocity, this.dynamicsExp) * 0.025 * intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(ghostAmp, now + 0.003);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus);

    source.start(now);

    const voice: ActiveVoice = {
      id: voiceId,
      midi,
      velocity: parentVelocity,
      startTime: now,
      state: 'down',
      source,
      filter,
      gain,
      isGhost: true,
    };

    source.onended = () => {
      this.cleanupVoice(voiceId);
    };

    this.activeVoices.push(voice);
  }

  /**
   * Keyup release handler with pedal awareness and damper physics.
   */
  public noteOff(voiceId: number): void {
    const voice = this.activeVoices.find((v) => v.id === voiceId);
    if (!voice || voice.state === 'released') return;

    // Sostenuto holds notes that were active when sostenuto was engaged
    if (this.isSostenutoDown && this.sostenutoHeldVoiceIds.has(voiceId)) {
      voice.state = 'sustained';
      return;
    }

    // Sustain pedal holds notes
    if (this.isSustainDown) {
      voice.state = 'sustained';
      // Apply half-pedal extra decay if depth < 98%
      if (this.pedalDepth < 0.98) {
        const decayTau = 0.8 + 14 * Math.pow(this.pedalDepth, 2);
        this.safeCancelAndHold(voice.gain.gain);
        voice.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, decayTau);
      }
      return;
    }

    this.releaseVoice(voice);
  }

  public setSustain(down: boolean): void {
    if (this.isSustainDown === down) return;
    this.isSustainDown = down;

    if (this.mechanics) {
      this.triggerMechanicsNoise();
    }

    if (!down) {
      // Releasing sustain pedal releases all voices that were held solely by the pedal
      const now = this.ctx.currentTime;
      for (const voice of this.activeVoices) {
        if (voice.state === 'sustained') {
          if (this.isSostenutoDown && this.sostenutoHeldVoiceIds.has(voice.id)) {
            continue;
          }
          this.releaseVoice(voice, now);
        }
      }
    }
  }

  public setSostenuto(down: boolean): void {
    if (this.isSostenutoDown === down) return;
    this.isSostenutoDown = down;

    if (this.mechanics) {
      this.triggerMechanicsNoise();
    }

    if (down) {
      this.sostenutoHeldVoiceIds.clear();
      for (const voice of this.activeVoices) {
        if (voice.state === 'down') {
          this.sostenutoHeldVoiceIds.add(voice.id);
        }
      }
    } else {
      this.sostenutoHeldVoiceIds.clear();
      if (!this.isSustainDown) {
        const now = this.ctx.currentTime;
        for (const voice of this.activeVoices) {
          if (voice.state === 'sustained') {
            this.releaseVoice(voice, now);
          }
        }
      }
    }
  }

  public setSoft(down: boolean): void {
    this.isSoftDown = down;
  }

  /**
   * Release damper logic using pitch-dependent exponential decay tau.
   */
  private releaseVoice(voice: ActiveVoice, atTime?: number): void {
    const now = atTime ?? this.ctx.currentTime;
    voice.state = 'released';

    const tau = calcReleaseTau(voice.midi, this.releaseMultiplier);
    this.safeCancelAndHold(voice.gain.gain, now);
    voice.gain.gain.setTargetAtTime(0.00001, now, tau);

    // Disconnect after damper silences the strings (7 tau gives -60 dB)
    try {
      voice.source.stop(now + tau * 7);
    } catch {
      // Already stopped
    }

    if (this.mechanics && !voice.isGhost) {
      this.triggerMechanicsNoise();
    }
  }

  private fadeAndStopVoice(voice: ActiveVoice, fadeDuration: number): void {
    const now = this.ctx.currentTime;
    voice.state = 'released';
    this.safeCancelAndHold(voice.gain.gain, now);
    voice.gain.gain.setTargetAtTime(0.00001, now, fadeDuration);
    try {
      voice.source.stop(now + fadeDuration * 4);
    } catch {
      // Already stopped
    }
  }

  private stealVoice(): void {
    // Priority 1: oldest already released voice
    let candidate = this.activeVoices.find((v) => v.state === 'released');
    // Priority 2: oldest voice
    if (!candidate && this.activeVoices.length > 0) {
      candidate = this.activeVoices[0];
    }
    if (candidate) {
      this.fadeAndStopVoice(candidate, 0.01);
    }
  }

  /**
   * Avoids AudioParam jump-to-zero bug when cancelling scheduled values.
   */
  private safeCancelAndHold(param: AudioParam, time?: number): void {
    const now = time ?? this.ctx.currentTime;
    const p = param as unknown as { cancelAndHoldAtTime?: (t: number) => void };
    if (typeof p.cancelAndHoldAtTime === 'function') {
      p.cancelAndHoldAtTime(now);
    } else {
      const currentVal = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(currentVal, now);
    }
  }

  /**
   * 25 ms lowpassed (400 Hz) noise burst at -50 dB simulating key-off felt/damper thud.
   */
  private triggerMechanicsNoise(): void {
    try {
      const now = this.ctx.currentTime;
      const buffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.025), this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(400, now);

      const gain = this.ctx.createGain();
      // -50 dB = ~0.00316
      gain.gain.setValueAtTime(0.00316, now);
      gain.gain.exponentialRampToValueAtTime(0.00001, now + 0.024);

      noise.connect(lp);
      lp.connect(gain);
      gain.connect(this.bus);

      noise.start(now);
      noise.stop(now + 0.025);
    } catch {
      // Noise burst non-critical
    }
  }

  private cleanupVoice(voiceId: number): void {
    const index = this.activeVoices.findIndex((v) => v.id === voiceId);
    if (index !== -1) {
      const [voice] = this.activeVoices.splice(index, 1);
      try {
        voice.source.disconnect();
        voice.filter.disconnect();
        voice.gain.disconnect();
      } catch {
        // Ignored
      }
      this.onVoiceCountChange?.(this.activeVoices.length);
    }
  }

  public panic(): void {
    const now = this.ctx.currentTime;
    for (const voice of this.activeVoices) {
      try {
        this.safeCancelAndHold(voice.gain.gain, now);
        voice.gain.gain.setTargetAtTime(0.00001, now, 0.01);
        voice.source.stop(now + 0.04);
      } catch {
        // Ignored
      }
    }
    this.activeVoices = [];
    this.sostenutoHeldVoiceIds.clear();
    this.isSustainDown = false;
    this.isSostenutoDown = false;
    this.isSoftDown = false;
    this.onVoiceCountChange?.(0);
  }
}