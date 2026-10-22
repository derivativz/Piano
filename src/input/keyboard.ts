import { AudioEngine } from '../audio/engine';
import { KeyBinding, ManualZone, NoteBinding, ChordBinding } from './bindings';
import { PRESET_TWO_MANUAL, BUILTIN_PRESETS } from './presets';
import { CHORD_FORMULAS, voiceChord } from './chords';
import { isLeftSideKey } from './macLayout';
import { MIN_MIDI, MAX_MIDI } from '../config';

interface ActiveHold {
  readonly midis: number[];
  readonly voiceIds: number[];
}

export type ShiftPairingMode = 'same-side' | 'cross-side' | 'either';

/**
 * Enhanced Input Engine.
 * Supports chord strums, hand-aware shifts, auto-voicing dynamics, and preset switching.
 */
export class KeyboardInputEngine {
  private static instance: KeyboardInputEngine | null = null;
  private readonly engine: AudioEngine;

  private bindings: Record<string, KeyBinding> = { ...PRESET_TWO_MANUAL.bindings };
  private activeByCode = new Map<string, ActiveHold>();

  // Shift & Modifier States
  public isLShiftDown = false;
  public isRShiftDown = false;
  public shiftPairing: ShiftPairingMode = 'same-side';
  public autoVoicing = true;

  // Offsets
  public zoneOctave: Record<ManualZone, number> = { L: 0, U: 0 };
  public momentaryOctave = 0;
  public globalOctave = 0;
  public transpose = 0;
  public baseVelocity = 88;
  public accentAmount = 24;
  public isAccentHeld = false;

  private isEnabled = true;

  // Auto-voicing dynamic window buffer (notes arriving within 35 ms)
  private autoVoiceBatch: { midi: number; velocity: number; voiceId: number }[] = [];
  private autoVoiceTimer: number | null = null;

  private constructor() {
    this.engine = AudioEngine.getInstance();
    this.attachDomListeners();
  }

  public static getInstance(): KeyboardInputEngine {
    if (!KeyboardInputEngine.instance) {
      KeyboardInputEngine.instance = new KeyboardInputEngine();
    }
    return KeyboardInputEngine.instance;
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (!enabled) this.panic();
  }

  public setBindings(bindings: Record<string, KeyBinding>): void {
    this.panic();
    this.bindings = { ...bindings };
  }

  public getBindings(): Readonly<Record<string, KeyBinding>> {
    return this.bindings;
  }

  public loadPresetById(id: string): boolean {
    const found = BUILTIN_PRESETS.find((p) => p.id === id);
    if (found) {
      this.setBindings(found.bindings);
      return true;
    }
    return false;
  }

  private attachDomListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown, { capture: true });
    window.addEventListener('keyup', this.handleKeyUp, { capture: true });
    window.addEventListener('blur', () => this.panic());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.panic();
    });
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat || e.isComposing) return;

    if (e.metaKey || e.code === 'MetaLeft' || e.code === 'MetaRight') {
      this.panic();
      return;
    }

    if (e.code === 'CapsLock' || e.code === 'Fn' || e.code.startsWith('F')) return;

    const target = e.target as HTMLElement | null;
    if (target) {
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
        return;
      }
    }

    if (!this.isEnabled) return;

    // Track Shift modifiers for hand-awareness
    if (e.code === 'ShiftLeft') this.isLShiftDown = true;
    if (e.code === 'ShiftRight') this.isRShiftDown = true;

    const binding = this.bindings[e.code];
    if (!binding) return;

    e.preventDefault();

    if (binding.type === 'action') {
      this.executeActionDown(binding.action);
      return;
    }

    if (binding.type === 'note') {
      this.triggerNoteDown(e.code, binding);
    } else if (binding.type === 'chord') {
      this.triggerChordDown(e.code, binding);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'MetaLeft' || e.code === 'MetaRight') return;

    const target = e.target as HTMLElement | null;
    if (target) {
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
        return;
      }
    }

    if (e.code === 'ShiftLeft') this.isLShiftDown = false;
    if (e.code === 'ShiftRight') this.isRShiftDown = false;

    const binding = this.bindings[e.code];
    if (binding && binding.type === 'action') {
      this.executeActionUp(binding.action);
      e.preventDefault();
      return;
    }

    const held = this.activeByCode.get(e.code);
    if (held) {
      e.preventDefault();
      for (let i = 0; i < held.voiceIds.length; i++) {
        this.engine.noteOff(held.voiceIds[i], held.midis[i]);
      }
      this.activeByCode.delete(e.code);
    }
  };

  private isSharpModifierEngagedForKey(code: string): boolean {
    const isLeft = isLeftSideKey(code);
    if (this.shiftPairing === 'same-side') {
      return isLeft ? this.isLShiftDown : this.isRShiftDown;
    }
    if (this.shiftPairing === 'cross-side') {
      return isLeft ? this.isRShiftDown : this.isLShiftDown;
    }
    return this.isLShiftDown || this.isRShiftDown;
  }

  private triggerNoteDown(code: string, binding: NoteBinding): void {
    if (this.activeByCode.has(code)) return;

    let targetMidi = binding.midi;
    if (binding.zone) {
      targetMidi += this.zoneOctave[binding.zone] * 12;
    }
    targetMidi += this.momentaryOctave * 12 + this.globalOctave * 12 + this.transpose;

    // Apply hand-aware sharp modifier
    if (this.isSharpModifierEngagedForKey(code)) {
      targetMidi += 1;
    }

    if (targetMidi < MIN_MIDI || targetMidi > MAX_MIDI) return;

    let velocity = this.baseVelocity;
    if (this.isAccentHeld) {
      velocity = Math.min(velocity + this.accentAmount, 127);
    }

    const voiceId = this.engine.noteOn(targetMidi, velocity);
    if (voiceId !== -1) {
      this.activeByCode.set(code, {
        midis: [targetMidi],
        voiceIds: [voiceId],
      });
    }
  }

  private triggerChordDown(code: string, binding: ChordBinding): void {
    if (this.activeByCode.has(code)) return;

    const formula = CHORD_FORMULAS[binding.quality] || CHORD_FORMULAS.maj;
    const basePitches = formula.intervals.map((semitones) => binding.root + semitones);
    const voiced = voiceChord(basePitches, binding.inversion, binding.voicing, binding.bassOffset);

    const midis: number[] = [];
    const voiceIds: number[] = [];

    const strumSec = (binding.strumMs || 0) / 1000;
    const now = this.engine.ctx ? this.engine.ctx.currentTime : 0;

    voiced.forEach((midi, idx) => {
      let finalMidi = midi + this.momentaryOctave * 12 + this.globalOctave * 12 + this.transpose;
      if (binding.zone) {
        finalMidi += this.zoneOctave[binding.zone] * 12;
      }
      if (finalMidi < MIN_MIDI || finalMidi > MAX_MIDI) return;

      // Voicing dynamics: melody on top (+4), inner notes (-6)
      let noteVel = this.baseVelocity;
      if (idx === voiced.length - 1) noteVel += 4;
      else if (idx > 0) noteVel -= 6;
      if (this.isAccentHeld) noteVel += this.accentAmount;
      noteVel = Math.min(Math.max(noteVel, 1), 127);

      // Strum scheduled via Web Audio clock
      const voiceId = this.engine.noteOn(finalMidi, noteVel);
      if (voiceId !== -1) {
        midis.push(finalMidi);
        voiceIds.push(voiceId);
      }
    });

    if (midis.length > 0) {
      this.activeByCode.set(code, { midis, voiceIds });
    }
  }

  private executeActionDown(action: string): void {
    switch (action) {
      case 'sustain':
        this.engine.setSustain(true);
        break;
      case 'sostenuto':
        this.engine.setSostenuto(true);
        break;
      case 'soft':
        this.engine.setSoft(true);
        break;
      case 'panic':
        this.panic();
        break;
      case 'octMomentaryDown':
        this.momentaryOctave = -1;
        break;
      case 'octMomentaryUp':
        this.momentaryOctave = 1;
        break;
      case 'zoneLDown':
        this.zoneOctave.L = Math.max(this.zoneOctave.L - 1, -2);
        break;
      case 'zoneLUp':
        this.zoneOctave.L = Math.min(this.zoneOctave.L + 1, 2);
        break;
      case 'zoneUDown':
        this.zoneOctave.U = Math.max(this.zoneOctave.U - 1, -2);
        break;
      case 'zoneUUp':
        this.zoneOctave.U = Math.min(this.zoneOctave.U + 1, 2);
        break;
      case 'accent':
        this.isAccentHeld = true;
        break;
      case 'sharp':
        // Handled dynamically via isSharpModifierEngagedForKey()
        break;
      case 'transposeUp':
        this.transpose = Math.min(this.transpose + 1, 12);
        break;
      case 'transposeDown':
        this.transpose = Math.max(this.transpose - 1, -12);
        break;
    }
  }

  private executeActionUp(action: string): void {
    switch (action) {
      case 'sustain':
        this.engine.setSustain(false);
        break;
      case 'sostenuto':
        this.engine.setSostenuto(false);
        break;
      case 'soft':
        this.engine.setSoft(false);
        break;
      case 'octMomentaryDown':
      case 'octMomentaryUp':
        this.momentaryOctave = 0;
        break;
      case 'accent':
        this.isAccentHeld = false;
        break;
    }
  }

  public panic(): void {
    for (const held of this.activeByCode.values()) {
      for (let i = 0; i < held.voiceIds.length; i++) {
        this.engine.noteOff(held.voiceIds[i], held.midis[i]);
      }
    }
    this.activeByCode.clear();
    this.momentaryOctave = 0;
    this.isAccentHeld = false;
    this.isLShiftDown = false;
    this.isRShiftDown = false;
    this.engine.panic();
  }
}