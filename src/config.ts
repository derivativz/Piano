/**
 * Global application constants.
 * Single source of truth for the 5-letter brand name, ranges, and sample manifest.
 */
export const BRAND = 'IVORY';

export const MIN_MIDI = 36; // C2
export const MAX_MIDI = 96; // C7
export const TOTAL_KEYS = 61;

export interface SampleDefinition {
  readonly note: string;
  readonly midi: number;
  readonly file: string;
}

// 23 chromatic anchors sampled at minor 3rd intervals (Alexander Holm / Salamander Grand)
export const SAMPLES: readonly SampleDefinition[] = [
  { note: 'A1', midi: 33, file: 'A1.mp3' },
  { note: 'C2', midi: 36, file: 'C2.mp3' },
  { note: 'Ds2', midi: 39, file: 'Ds2.mp3' },
  { note: 'Fs2', midi: 42, file: 'Fs2.mp3' },
  { note: 'A2', midi: 45, file: 'A2.mp3' },
  { note: 'C3', midi: 48, file: 'C3.mp3' },
  { note: 'Ds3', midi: 51, file: 'Ds3.mp3' },
  { note: 'Fs3', midi: 54, file: 'Fs3.mp3' },
  { note: 'A3', midi: 57, file: 'A3.mp3' },
  { note: 'C4', midi: 60, file: 'C4.mp3' },
  { note: 'Ds4', midi: 63, file: 'Ds4.mp3' },
  { note: 'Fs4', midi: 66, file: 'Fs4.mp3' },
  { note: 'A4', midi: 69, file: 'A4.mp3' },
  { note: 'C5', midi: 72, file: 'C5.mp3' },
  { note: 'Ds5', midi: 75, file: 'Ds5.mp3' },
  { note: 'Fs5', midi: 78, file: 'Fs5.mp3' },
  { note: 'A5', midi: 81, file: 'A5.mp3' },
  { note: 'C6', midi: 84, file: 'C6.mp3' },
  { note: 'Ds6', midi: 87, file: 'Ds6.mp3' },
  { note: 'Fs6', midi: 90, file: 'Fs6.mp3' },
  { note: 'A6', midi: 93, file: 'A6.mp3' },
  { note: 'C7', midi: 96, file: 'C7.mp3' },
  { note: 'Ds7', midi: 99, file: 'Ds7.mp3' },
] as const;

// Base paths checked sequentially. Falls through on 404 or HTML fallback.
export const SAMPLE_BASES: readonly string[] = [
  './samples/',
  'https://tonejs.github.io/audio/salamander/',
] as const;

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export function midiToNoteName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const name = NOTE_NAMES[midi % 12];
  return `${name}${octave}`;
}

export function isBlackKey(midi: number): boolean {
  const noteIndex = midi % 12;
  return noteIndex === 1 || noteIndex === 3 || noteIndex === 6 || noteIndex === 8 || noteIndex === 10;
}