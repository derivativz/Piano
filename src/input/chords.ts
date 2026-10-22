import { NOTE_NAMES, midiToNoteName } from '../config';

export type ChordQuality =
  | 'maj'
  | 'min'
  | 'dim'
  | 'aug'
  | 'sus2'
  | 'sus4'
  | '5'
  | '6'
  | 'm6'
  | '7'
  | 'maj7'
  | 'm7'
  | 'mMaj7'
  | 'm7b5'
  | 'dim7'
  | 'add9'
  | '9'
  | 'maj9'
  | 'm9';

export type VoicingType = 'close' | 'open' | 'pianist';

export interface ChordFormula {
  readonly name: string;
  readonly intervals: readonly number[];
  readonly symbol: string;
}

export const CHORD_FORMULAS: Record<ChordQuality, ChordFormula> = {
  maj: { name: 'Major', intervals: [0, 4, 7], symbol: '' },
  min: { name: 'Minor', intervals: [0, 3, 7], symbol: 'm' },
  dim: { name: 'Diminished', intervals: [0, 3, 6], symbol: 'dim' },
  aug: { name: 'Augmented', intervals: [0, 4, 8], symbol: 'aug' },
  sus2: { name: 'Suspended 2nd', intervals: [0, 2, 7], symbol: 'sus2' },
  sus4: { name: 'Suspended 4th', intervals: [0, 5, 7], symbol: 'sus4' },
  '5': { name: 'Fifth / Power', intervals: [0, 7, 12], symbol: '5' },
  '6': { name: 'Major 6th', intervals: [0, 4, 7, 9], symbol: '6' },
  m6: { name: 'Minor 6th', intervals: [0, 3, 7, 9], symbol: 'm6' },
  '7': { name: 'Dominant 7th', intervals: [0, 4, 7, 10], symbol: '7' },
  maj7: { name: 'Major 7th', intervals: [0, 4, 7, 11], symbol: 'maj7' },
  m7: { name: 'Minor 7th', intervals: [0, 3, 7, 10], symbol: 'm7' },
  mMaj7: { name: 'Minor Major 7th', intervals: [0, 3, 7, 11], symbol: 'mMaj7' },
  m7b5: { name: 'Half-Diminished 7th', intervals: [0, 3, 6, 10], symbol: 'm7b5' },
  dim7: { name: 'Diminished 7th', intervals: [0, 3, 6, 9], symbol: 'dim7' },
  add9: { name: 'Added 9th', intervals: [0, 4, 7, 14], symbol: 'add9' },
  '9': { name: 'Dominant 9th', intervals: [0, 4, 7, 10, 14], symbol: '9' },
  maj9: { name: 'Major 9th', intervals: [0, 4, 7, 11, 14], symbol: 'maj9' },
  m9: { name: 'Minor 9th', intervals: [0, 3, 7, 10, 14], symbol: 'm9' },
};

export type ScaleMode = 'major' | 'natural_minor' | 'harmonic_minor' | 'dorian' | 'mixolydian';

export const SCALE_INTERVALS: Record<ScaleMode, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  natural_minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
};

/**
 * Builds diatonic scale degrees across octaves.
 */
export function getScaleMidiNotes(rootPitchClass: number, mode: ScaleMode, octave: number): number[] {
  const intervals = SCALE_INTERVALS[mode];
  const baseMidi = 12 * (octave + 1) + (rootPitchClass % 12);
  return intervals.map((interval) => baseMidi + interval);
}

/**
 * Builds diatonic chords by stacking thirds on scale degrees.
 */
export function buildDiatonicChord(
  degree1to7: number,
  mode: ScaleMode,
  rootPitchClass: number,
  octave: number,
  isSeventh = false
): number[] {
  const scale = SCALE_INTERVALS[mode];
  const scaleLen = scale.length;
  const degZero = (degree1to7 - 1) % scaleLen;

  const getPitchOffset = (stepIndex: number): number => {
    const totalStep = degZero + stepIndex;
    const octWrap = Math.floor(totalStep / scaleLen);
    const degreeInOctave = totalStep % scaleLen;
    return octWrap * 12 + scale[degreeInOctave];
  };

  const baseMidi = 12 * (octave + 1) + (rootPitchClass % 12);
  const chordSteps = isSeventh ? [0, 2, 4, 6] : [0, 2, 4];
  return chordSteps.map((step) => baseMidi + getPitchOffset(step));
}

/**
 * Shapes raw chord pitches into open, close, or pianist voicings with inversions.
 */
export function voiceChord(
  pitches: readonly number[],
  inversion: 0 | 1 | 2 | 3,
  voicing: VoicingType,
  bassOffset: 0 | -12 | -24 = 0
): number[] {
  if (pitches.length === 0) return [];
  const sorted = [...pitches].sort((a, b) => a - b);

  // Apply Inversions: raise the lowest i notes by an octave
  const invCount = Math.min(inversion, sorted.length - 1);
  for (let i = 0; i < invCount; i++) {
    const lowest = sorted.shift()!;
    sorted.push(lowest + 12);
  }
  sorted.sort((a, b) => a - b);

  // Apply Voicings
  let voiced = [...sorted];
  if (voicing === 'open' && voiced.length >= 3) {
    // Drop 2nd-from-top note down an octave (Drop-2 style)
    const dropIndex = voiced.length - 2;
    voiced[dropIndex] -= 12;
    voiced.sort((a, b) => a - b);
  } else if (voicing === 'pianist') {
    // Triad / 7th placed above Middle C (60)
    voiced = voiced.map((note) => (note < 60 ? note + 12 : note));
  }

  // Prepend acoustic root bass note if offset requested
  if (bassOffset !== 0) {
    const rootNote = sorted[0] + bassOffset;
    if (!voiced.includes(rootNote)) {
      voiced.unshift(rootNote);
    }
  }

  return [...new Set(voiced)].sort((a, b) => a - b);
}

/**
 * Real-time Chord Detector.
 * Matches active pitch-class sets against standard root permutations,
 * formatting slash-bass notations (e.g. "Cmaj7/E", "F#m9").
 */
export function detectChord(activeMidis: readonly number[]): string {
  if (activeMidis.length === 0) return '';
  if (activeMidis.length === 1) return midiToNoteName(activeMidis[0]);

  const sortedMidis = [...activeMidis].sort((a, b) => a - b);
  const bassMidi = sortedMidis[0];
  const bassName = NOTE_NAMES[bassMidi % 12];

  if (activeMidis.length === 2) {
    const interval = Math.abs(sortedMidis[1] - sortedMidis[0]) % 12;
    const intervalNames: Record<number, string> = {
      1: 'Min 2nd',
      2: 'Maj 2nd',
      3: 'Min 3rd',
      4: 'Maj 3rd',
      5: '4th',
      6: 'Tritone',
      7: '5th',
      8: 'Min 6th',
      9: 'Maj 6th',
      10: 'Min 7th',
      11: 'Maj 7th',
    };
    return `${NOTE_NAMES[sortedMidis[0] % 12]} + ${NOTE_NAMES[sortedMidis[1] % 12]} (${intervalNames[interval] || 'Interval'})`;
  }

  // Pitch-class set (0-11)
  const pitchClasses = new Set(sortedMidis.map((m) => m % 12));

  // Search best matching chord root and quality
  for (let rootPC = 0; rootPC < 12; rootPC++) {
    const rootName = NOTE_NAMES[rootPC];

    for (const [qualityKey, formula] of Object.entries(CHORD_FORMULAS)) {
      const formulaPCSet = new Set(formula.intervals.map((semitones) => (rootPC + semitones) % 12));

      // Check for exact pitch class match
      if (formulaPCSet.size === pitchClasses.size) {
        let isMatch = true;
        for (const pc of formulaPCSet) {
          if (!pitchClasses.has(pc)) {
            isMatch = false;
            break;
          }
        }

        if (isMatch) {
          const chordLabel = `${rootName}${formula.symbol}`;
          if (bassMidi % 12 !== rootPC) {
            return `${chordLabel}/${bassName}`;
          }
          return chordLabel;
        }
      }
    }
  }

  // Fallback to highest note or root name
  return `${NOTE_NAMES[sortedMidis[0] % 12]} Cluster (${activeMidis.length} notes)`;
}