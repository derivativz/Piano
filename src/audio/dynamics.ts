/**
 * Mathematical dynamics curves translating 7-bit MIDI velocity into
 * realistic acoustic piano amplitude and dynamic hammer brightness.
 */

/**
 * Calculates linear voice gain from velocity.
 * Real concert grands exhibit an exponential acoustic output curve.
 */
export function calcAmp(velocity: number, exponent: number): number {
  const norm = Math.min(Math.max(velocity, 1), 127) / 127;
  return 0.85 * Math.pow(norm, exponent);
}

/**
 * Velocity-to-timbre: real felt hammers strike softer at low velocities,
 * producing very few high harmonics. Hard strikes yield full spectral brightness.
 * Formula: 900 * (22000 / 900) ^ (v ^ 0.85) Hz clamped to Nyquist safety.
 */
export function calcFilterCutoff(velocity: number, sampleRate: number): number {
  const norm = Math.min(Math.max(velocity, 1), 127) / 127;
  const minFreq = 900;
  const maxFreq = 21000;
  const rangeRatio = maxFreq / minFreq;
  const calculated = minFreq * Math.pow(rangeRatio, Math.pow(norm, 0.85));
  const nyquistSafety = Math.min(calculated, sampleRate * 0.45);
  return Math.max(minFreq, nyquistSafety);
}

/**
 * Calculates damper fall time (release tau).
 * Bass strings have massive mass and take much longer to silence than thin treble strings.
 * tau = clamp(0.36 * 2^(-(midi-36)/30), 0.07, 0.36) * releaseMultiplier
 */
export function calcReleaseTau(midi: number, releaseMultiplier: number): number {
  const baseTau = 0.36 * Math.pow(2, -(midi - 36) / 30);
  const clamped = Math.min(Math.max(baseTau, 0.07), 0.36);
  return clamped * releaseMultiplier;
}