/**
 * Generic keyboard binding data structures.
 */

export type ManualZone = 'L' | 'U';

export interface NoteBinding {
  readonly type: 'note';
  readonly midi: number;
  readonly zone?: ManualZone;
}

export type ChordQuality = 'maj' | 'min' | 'dim' | 'aug' | 'sus2' | 'sus4' | '7' | 'maj7' | 'm7' | 'add9' | '9';

export interface ChordBinding {
  readonly type: 'chord';
  readonly root: number; // Root MIDI
  readonly quality: ChordQuality;
  readonly inversion: 0 | 1 | 2 | 3;
  readonly voicing: 'close' | 'open' | 'pianist';
  readonly strumMs: number;
  readonly bassOffset: 0 | -12 | -24;
  readonly zone?: ManualZone;
}

export type PianoAction =
  | 'sustain'
  | 'sostenuto'
  | 'soft'
  | 'panic'
  | 'octMomentaryUp'
  | 'octMomentaryDown'
  | 'zoneLUp'
  | 'zoneLDown'
  | 'zoneUUp'
  | 'zoneUDown'
  | 'accent'
  | 'sharp'
  | 'transposeUp'
  | 'transposeDown';

export interface ActionBinding {
  readonly type: 'action';
  readonly action: PianoAction;
}

export type KeyBinding = NoteBinding | ChordBinding | ActionBinding;

export interface LayoutPreset {
  readonly id: string;
  readonly name: string;
  readonly bindings: Record<string, KeyBinding>;
  readonly description: string;
}

export interface ResolvedNoteStrike {
  readonly midis: number[];
  readonly velocityDelta: number;
}