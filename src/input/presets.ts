import { LayoutPreset } from './bindings';

/**
 * PRESET A: "Pianist (Two-Manual)" - DEFAULT
 * Exploits the physical stagger of MacBook keys for continuous C3-A5 reach.
 */
export const PRESET_TWO_MANUAL: LayoutPreset = {
  id: 'preset-two-manual',
  name: 'Pianist (Two-Manual)',
  description: 'Physical stagger matching piano keys. Two independent manuals with octave latches.',
  bindings: {
    // LOWER MANUAL: Whites (C3 to E4)
    KeyZ: { type: 'note', midi: 48, zone: 'L' },
    KeyX: { type: 'note', midi: 50, zone: 'L' },
    KeyC: { type: 'note', midi: 52, zone: 'L' },
    KeyV: { type: 'note', midi: 53, zone: 'L' },
    KeyB: { type: 'note', midi: 55, zone: 'L' },
    KeyN: { type: 'note', midi: 57, zone: 'L' },
    KeyM: { type: 'note', midi: 59, zone: 'L' },
    Comma: { type: 'note', midi: 60, zone: 'L' },
    Period: { type: 'note', midi: 62, zone: 'L' },
    Slash: { type: 'note', midi: 64, zone: 'L' },

    // LOWER MANUAL: Blacks
    KeyS: { type: 'note', midi: 49, zone: 'L' },
    KeyD: { type: 'note', midi: 51, zone: 'L' },
    KeyG: { type: 'note', midi: 54, zone: 'L' },
    KeyH: { type: 'note', midi: 56, zone: 'L' },
    KeyJ: { type: 'note', midi: 58, zone: 'L' },
    KeyL: { type: 'note', midi: 61, zone: 'L' },
    Semicolon: { type: 'note', midi: 63, zone: 'L' },

    // UPPER MANUAL: Whites (C4 to A5)
    KeyQ: { type: 'note', midi: 60, zone: 'U' },
    KeyW: { type: 'note', midi: 62, zone: 'U' },
    KeyE: { type: 'note', midi: 64, zone: 'U' },
    KeyR: { type: 'note', midi: 65, zone: 'U' },
    KeyT: { type: 'note', midi: 67, zone: 'U' },
    KeyY: { type: 'note', midi: 69, zone: 'U' },
    KeyU: { type: 'note', midi: 71, zone: 'U' },
    KeyI: { type: 'note', midi: 72, zone: 'U' },
    KeyO: { type: 'note', midi: 74, zone: 'U' },
    KeyP: { type: 'note', midi: 76, zone: 'U' },
    BracketLeft: { type: 'note', midi: 77, zone: 'U' },
    BracketRight: { type: 'note', midi: 79, zone: 'U' },
    Backslash: { type: 'note', midi: 81, zone: 'U' },

    // UPPER MANUAL: Blacks
    Digit2: { type: 'note', midi: 61, zone: 'U' },
    Digit3: { type: 'note', midi: 63, zone: 'U' },
    Digit5: { type: 'note', midi: 66, zone: 'U' },
    Digit6: { type: 'note', midi: 68, zone: 'U' },
    Digit7: { type: 'note', midi: 70, zone: 'U' },
    Digit9: { type: 'note', midi: 73, zone: 'U' },
    Digit0: { type: 'note', midi: 75, zone: 'U' },
    Equal: { type: 'note', midi: 78, zone: 'U' },
    Backspace: { type: 'note', midi: 80, zone: 'U' },

    // Pedals & Actions
    Space: { type: 'action', action: 'sustain' },
    Tab: { type: 'action', action: 'soft' },
    Backquote: { type: 'action', action: 'sostenuto' },
    Escape: { type: 'action', action: 'panic' },
    AltLeft: { type: 'action', action: 'octMomentaryDown' },
    AltRight: { type: 'action', action: 'octMomentaryUp' },
    ArrowLeft: { type: 'action', action: 'zoneLDown' },
    ArrowRight: { type: 'action', action: 'zoneLUp' },
    ArrowDown: { type: 'action', action: 'zoneUDown' },
    ArrowUp: { type: 'action', action: 'zoneUUp' },
    ShiftLeft: { type: 'action', action: 'accent' },
    ShiftRight: { type: 'action', action: 'accent' },
  },
};

/**
 * PRESET B: "Full-Span 61 (Virtual-Piano compatible)"
 * All 61 keys accessible simultaneously across 4 keyboard rows.
 * Digit1..Digit0 = C2..E3; KeyQ..KeyP = F3..A4; KeyA..KeyL = B4..C6; KeyZ..KeyM = D6..C7.
 * Middle C (60) is KeyT. Shift sharpens notes (+1 semitone) with Hand-Aware pairing.
 */
export const PRESET_FULL_SPAN_61: LayoutPreset = {
  id: 'preset-full-span',
  name: 'Full-Span 61 (Virtual-Piano)',
  description: 'All 61 keys reachable without octave switching. Shift plays chromatic sharps.',
  bindings: {
    // Row 1 (Octave 2-3 whites: C2 to E3)
    Digit1: { type: 'note', midi: 36 }, // C2
    Digit2: { type: 'note', midi: 38 }, // D2
    Digit3: { type: 'note', midi: 40 }, // E2
    Digit4: { type: 'note', midi: 41 }, // F2
    Digit5: { type: 'note', midi: 43 }, // G2
    Digit6: { type: 'note', midi: 45 }, // A2
    Digit7: { type: 'note', midi: 47 }, // B2
    Digit8: { type: 'note', midi: 48 }, // C3
    Digit9: { type: 'note', midi: 50 }, // D3
    Digit0: { type: 'note', midi: 52 }, // E3

    // Row 2 (Octave 3-4 whites: F3 to A4)
    KeyQ: { type: 'note', midi: 53 }, // F3
    KeyW: { type: 'note', midi: 55 }, // G3
    KeyE: { type: 'note', midi: 57 }, // A3
    KeyR: { type: 'note', midi: 59 }, // B3
    KeyT: { type: 'note', midi: 60 }, // C4 (Middle C)
    KeyY: { type: 'note', midi: 62 }, // D4
    KeyU: { type: 'note', midi: 64 }, // E4
    KeyI: { type: 'note', midi: 65 }, // F4
    KeyO: { type: 'note', midi: 67 }, // G4
    KeyP: { type: 'note', midi: 69 }, // A4

    // Row 3 (Octave 4-6 whites: B4 to C6)
    KeyA: { type: 'note', midi: 71 }, // B4
    KeyS: { type: 'note', midi: 72 }, // C5
    KeyD: { type: 'note', midi: 74 }, // D5
    KeyF: { type: 'note', midi: 76 }, // E5
    KeyG: { type: 'note', midi: 77 }, // F5
    KeyH: { type: 'note', midi: 79 }, // G5
    KeyJ: { type: 'note', midi: 81 }, // A5
    KeyK: { type: 'note', midi: 83 }, // B5
    KeyL: { type: 'note', midi: 84 }, // C6

    // Row 4 (Octave 6-7 whites: D6 to C7)
    KeyZ: { type: 'note', midi: 86 }, // D6
    KeyX: { type: 'note', midi: 88 }, // E6
    KeyC: { type: 'note', midi: 89 }, // F6
    KeyV: { type: 'note', midi: 91 }, // G6
    KeyB: { type: 'note', midi: 93 }, // A6
    KeyN: { type: 'note', midi: 95 }, // B6
    KeyM: { type: 'note', midi: 96 }, // C7

    // Sharps & Pedals
    ShiftLeft: { type: 'action', action: 'sharp' },
    ShiftRight: { type: 'action', action: 'sharp' },
    Space: { type: 'action', action: 'sustain' },
    Tab: { type: 'action', action: 'soft' },
    Backquote: { type: 'action', action: 'sostenuto' },
    Escape: { type: 'action', action: 'panic' },
  },
};

/**
 * PRESET C: "Chord Pads (Songwriter)"
 * Q..U: Diatonic Triads I-VII with root -12.
 * A..J: Diatonic 7th chords with root -24 (pianist voicing).
 * Z..M: Single bass scale roots in octave 2.
 * 1..7: Melody notes of the scale in octave 5.
 */
export const PRESET_CHORD_PADS: LayoutPreset = {
  id: 'preset-chord-pads',
  name: 'Chord Pads (Songwriter)',
  description: 'Diatonic triads, 7th chords, bass roots, and melody lines for rapid songwriting.',
  bindings: {
    // ROW Q..U: Diatonic Triads (C Major scale degrees I to VII)
    KeyQ: { type: 'chord', root: 60, quality: 'maj', inversion: 0, voicing: 'close', strumMs: 14, bassOffset: -12 }, // I: C
    KeyW: { type: 'chord', root: 62, quality: 'min', inversion: 0, voicing: 'close', strumMs: 14, bassOffset: -12 }, // ii: Dm
    KeyE: { type: 'chord', root: 64, quality: 'min', inversion: 0, voicing: 'close', strumMs: 14, bassOffset: -12 }, // iii: Em
    KeyR: { type: 'chord', root: 65, quality: 'maj', inversion: 0, voicing: 'close', strumMs: 14, bassOffset: -12 }, // IV: F
    KeyT: { type: 'chord', root: 67, quality: 'maj', inversion: 0, voicing: 'close', strumMs: 14, bassOffset: -12 }, // V: G
    KeyY: { type: 'chord', root: 69, quality: 'min', inversion: 0, voicing: 'close', strumMs: 14, bassOffset: -12 }, // vi: Am
    KeyU: { type: 'chord', root: 71, quality: 'dim', inversion: 0, voicing: 'close', strumMs: 14, bassOffset: -12 }, // vii°: Bdim

    // ROW A..J: Diatonic 7th Chords with bass -24 (pianist voicing)
    KeyA: { type: 'chord', root: 60, quality: 'maj7', inversion: 0, voicing: 'pianist', strumMs: 18, bassOffset: -24 }, // Cmaj7
    KeyS: { type: 'chord', root: 62, quality: 'm7', inversion: 0, voicing: 'pianist', strumMs: 18, bassOffset: -24 },   // Dm7
    KeyD: { type: 'chord', root: 64, quality: 'm7', inversion: 0, voicing: 'pianist', strumMs: 18, bassOffset: -24 },   // Em7
    KeyF: { type: 'chord', root: 65, quality: 'maj7', inversion: 0, voicing: 'pianist', strumMs: 18, bassOffset: -24 }, // Fmaj7
    KeyG: { type: 'chord', root: 67, quality: '7', inversion: 0, voicing: 'pianist', strumMs: 18, bassOffset: -24 },    // G7
    KeyH: { type: 'chord', root: 69, quality: 'm7', inversion: 0, voicing: 'pianist', strumMs: 18, bassOffset: -24 },   // Am7
    KeyJ: { type: 'chord', root: 71, quality: 'm7b5', inversion: 0, voicing: 'pianist', strumMs: 18, bassOffset: -24 }, // Bm7b5

    // ROW Z..M: Single bass scale roots in octave 2
    KeyZ: { type: 'note', midi: 36 }, // C2
    KeyX: { type: 'note', midi: 38 }, // D2
    KeyC: { type: 'note', midi: 40 }, // E2
    KeyV: { type: 'note', midi: 41 }, // F2
    KeyB: { type: 'note', midi: 43 }, // G2
    KeyN: { type: 'note', midi: 45 }, // A2
    KeyM: { type: 'note', midi: 47 }, // B2

    // Number Row 1-7: Lead melody notes in octave 5
    Digit1: { type: 'note', midi: 72 }, // C5
    Digit2: { type: 'note', midi: 74 }, // D5
    Digit3: { type: 'note', midi: 76 }, // E5
    Digit4: { type: 'note', midi: 77 }, // F5
    Digit5: { type: 'note', midi: 79 }, // G5
    Digit6: { type: 'note', midi: 81 }, // A5
    Digit7: { type: 'note', midi: 83 }, // B5

    // Modifiers & Pedals
    Space: { type: 'action', action: 'sustain' },
    Tab: { type: 'action', action: 'soft' },
    Backquote: { type: 'action', action: 'sostenuto' },
    Escape: { type: 'action', action: 'panic' },
  },
};

export const BUILTIN_PRESETS: readonly LayoutPreset[] = [
  PRESET_TWO_MANUAL,
  PRESET_FULL_SPAN_61,
  PRESET_CHORD_PADS,
];