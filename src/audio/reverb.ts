/**
 * Procedural stereo impulse response generator and dual-convolver crossfader.
 * Zero external downloads; generates authentic acoustic rooms with early reflections
 * and frequency-dependent air absorption.
 */

export type ReverbPresetName = 'Dry' | 'Studio' | 'Hall' | 'Cathedral';

export interface ReverbPresetConfig {
  readonly rt60: number; // Reverb time in seconds
  readonly preDelayMs: number; // Initial pre-delay in ms
  readonly wetGain: number; // Default wet gain
}

export const REVERB_PRESETS: Record<ReverbPresetName, ReverbPresetConfig> = {
  Dry: { rt60: 0.05, preDelayMs: 0, wetGain: 0.0 },
  Studio: { rt60: 0.9, preDelayMs: 12, wetGain: 0.14 },
  Hall: { rt60: 2.2, preDelayMs: 22, wetGain: 0.18 },
  Cathedral: { rt60: 4.5, preDelayMs: 35, wetGain: 0.24 },
};

export class ProceduralReverb {
  private readonly ctx: AudioContext;
  private convolverA: ConvolverNode;
  private convolverB: ConvolverNode;
  private gainA: GainNode;
  private gainB: GainNode;
  private currentActive: 'A' | 'B' = 'A';
  public readonly input: GainNode;
  public readonly output: GainNode;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.output = ctx.createGain();

    this.convolverA = ctx.createConvolver();
    this.convolverA.normalize = true;
    this.convolverB = ctx.createConvolver();
    this.convolverB.normalize = true;

    this.gainA = ctx.createGain();
    this.gainA.gain.setValueAtTime(1, ctx.currentTime);
    this.gainB = ctx.createGain();
    this.gainB.gain.setValueAtTime(0, ctx.currentTime);

    this.input.connect(this.convolverA);
    this.input.connect(this.convolverB);
    this.convolverA.connect(this.gainA);
    this.convolverB.connect(this.gainB);
    this.gainA.connect(this.output);
    this.gainB.connect(this.output);

    // Initialise default Hall IR
    this.convolverA.buffer = this.generateImpulseResponse(REVERB_PRESETS.Hall);
  }

  /**
   * Generates a stereo impulse response with decorrelated noise, exponential tail,
   * frequency-dependent high-end damping, and discrete early reflections.
   */
  public generateImpulseResponse(preset: ReverbPresetConfig): AudioBuffer {
    const sampleRate = this.ctx.sampleRate;
    const duration = Math.max(preset.rt60, 0.1);
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(2, length, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    const preDelaySamples = Math.floor((preset.preDelayMs / 1000) * sampleRate);
    // Exponential decay constant: amplitude drops by 60 dB (-6.91 in natural log) over RT60
    const decayConstant = 6.907755 / preset.rt60;

    // Early reflection taps (ms) with stereo offset
    const earlyTapsMs = [14, 21, 28, 35, 43, 51, 58, 67];
    const leftEarly = new Float32Array(length);
    const rightEarly = new Float32Array(length);

    for (let i = 0; i < earlyTapsMs.length; i++) {
      const tapTimeL = (preset.preDelayMs + earlyTapsMs[i]) / 1000;
      const tapTimeR = (preset.preDelayMs + earlyTapsMs[i] * 1.08) / 1000;
      const indexL = Math.floor(tapTimeL * sampleRate);
      const indexR = Math.floor(tapTimeR * sampleRate);
      const tapAmp = Math.exp(-decayConstant * tapTimeL) * 0.45 * (i % 2 === 0 ? 1 : -1);

      if (indexL < length) leftEarly[indexL] += tapAmp;
      if (indexR < length) rightEarly[indexR] += tapAmp * 0.9;
    }

    // One-pole recursive lowpass state for HF air damping simulation
    let lpLeft = 0;
    let lpRight = 0;

    for (let i = 0; i < length; i++) {
      if (i < preDelaySamples) {
        left[i] = 0;
        right[i] = 0;
        continue;
      }

      const t = (i - preDelaySamples) / sampleRate;
      const env = Math.exp(-decayConstant * t);

      // Damp HF progressively: filter coefficient glides from bright (0.85) to dark (0.05)
      const progress = Math.min(t / duration, 1.0);
      const filterCoeff = 0.85 * (1.0 - progress) + 0.05 * progress;

      // Decorrelated white noise burst
      const rawNoiseL = (Math.random() * 2 - 1) * env;
      const rawNoiseR = (Math.random() * 2 - 1) * env;

      lpLeft = lpLeft * (1.0 - filterCoeff) + rawNoiseL * filterCoeff;
      lpRight = lpRight * (1.0 - filterCoeff) + rawNoiseR * filterCoeff;

      left[i] = lpLeft + leftEarly[i];
      right[i] = lpRight + rightEarly[i];
    }

    return buffer;
  }

  /**
   * Seamless crossfade between two convolvers so switching rooms never creates clicks.
   */
  public setPreset(name: ReverbPresetName): void {
    if (name === 'Dry') {
      const now = this.ctx.currentTime;
      this.gainA.gain.setTargetAtTime(0, now, 0.04);
      this.gainB.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    const preset = REVERB_PRESETS[name];
    const newBuffer = this.generateImpulseResponse(preset);
    const now = this.ctx.currentTime;
    const fadeDuration = 0.08;

    if (this.currentActive === 'A') {
      this.convolverB.buffer = newBuffer;
      this.gainA.gain.setTargetAtTime(0, now, fadeDuration);
      this.gainB.gain.setTargetAtTime(1, now, fadeDuration);
      this.currentActive = 'B';
    } else {
      this.convolverA.buffer = newBuffer;
      this.gainB.gain.setTargetAtTime(0, now, fadeDuration);
      this.gainA.gain.setTargetAtTime(1, now, fadeDuration);
      this.currentActive = 'A';
    }
  }
}