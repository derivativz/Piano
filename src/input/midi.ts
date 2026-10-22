import { AudioEngine } from '../audio/engine';
import { MIN_MIDI, MAX_MIDI } from '../config';

export interface MidiDeviceState {
  readonly id: string;
  readonly name: string;
  readonly manufacturer: string;
  readonly state: string;
}

export type MidiStatusListener = (devices: readonly MidiDeviceState[], isSupported: boolean) => void;

/**
 * Hardware Web MIDI Manager.
 * Operates purely outside React.
 * Supports Chromium and Firefox browsers (safely detects Safari's lack of Web MIDI).
 * Translates NoteOn, NoteOff, and Control Change (CC64 Sustain, CC67 Soft, CC120/123 Panic).
 */
export class MidiManager {
  private static instance: MidiManager | null = null;
  private readonly engine: AudioEngine;

  private isSupported = false;
  private midiAccess: MIDIAccess | null = null;
  private activeMidiVoices = new Map<number, number>(); // midiPitch -> voiceId
  private connectedDevices: MidiDeviceState[] = [];
  private listeners = new Set<MidiStatusListener>();

  private constructor() {
    this.engine = AudioEngine.getInstance();
    this.initMidi();
  }

  public static getInstance(): MidiManager {
    if (!MidiManager.instance) {
      MidiManager.instance = new MidiManager();
    }
    return MidiManager.instance;
  }

  public isMidiSupported(): boolean {
    return this.isSupported;
  }

  public getConnectedDevices(): readonly MidiDeviceState[] {
    return this.connectedDevices;
  }

  public subscribe(listener: MidiStatusListener): () => void {
    this.listeners.add(listener);
    listener(this.connectedDevices, this.isSupported);
    return () => this.listeners.delete(listener);
  }

  private emitStatus(): void {
    for (const listener of this.listeners) {
      listener(this.connectedDevices, this.isSupported);
    }
  }

  private async initMidi(): Promise<void> {
    if (typeof navigator === 'undefined' || !('requestMIDIAccess' in navigator)) {
      this.isSupported = false;
      this.emitStatus();
      return;
    }

    try {
      this.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      this.isSupported = true;
      this.updateDeviceList();

      this.midiAccess.onstatechange = () => {
        this.updateDeviceList();
      };
    } catch {
      this.isSupported = false;
      this.emitStatus();
    }
  }

  private updateDeviceList(): void {
    if (!this.midiAccess) return;

    const devices: MidiDeviceState[] = [];
    const inputs = this.midiAccess.inputs.values();

    for (const input of inputs) {
      // Detach existing listener to avoid double triggers
      input.onmidimessage = null;
      input.onmidimessage = this.handleMidiMessage;

      devices.push({
        id: input.id,
        name: input.name || 'External MIDI Device',
        manufacturer: input.manufacturer || 'Standard MIDI',
        state: input.state || 'connected',
      });
    }

    this.connectedDevices = devices;
    this.emitStatus();
  }

  private handleMidiMessage = (event: MIDIMessageEvent): void => {
    const data = event.data;
    if (!data || data.length < 2) return;

    const status = data[0] & 0xf0;
    const noteOrControl = data[1];
    const velocityOrValue = data.length > 2 ? data[2] : 0;

    switch (status) {
      case 0x90: {
        // Note On (or Note Off if velocity is 0)
        if (velocityOrValue > 0) {
          this.handleNoteOn(noteOrControl, velocityOrValue);
        } else {
          this.handleNoteOff(noteOrControl);
        }
        break;
      }
      case 0x80: {
        // Note Off
        this.handleNoteOff(noteOrControl);
        break;
      }
      case 0xb0: {
        // Control Change (CC)
        this.handleControlChange(noteOrControl, velocityOrValue);
        break;
      }
    }
  };

  private handleNoteOn(midi: number, velocity: number): void {
    if (midi < MIN_MIDI || midi > MAX_MIDI) return;

    // Retrigger check
    if (this.activeMidiVoices.has(midi)) {
      const oldVoiceId = this.activeMidiVoices.get(midi)!;
      this.engine.noteOff(oldVoiceId, midi);
      this.activeMidiVoices.delete(midi);
    }

    const voiceId = this.engine.noteOn(midi, velocity);
    if (voiceId !== -1) {
      this.activeMidiVoices.set(midi, voiceId);
    }
  }

  private handleNoteOff(midi: number): void {
    const voiceId = this.activeMidiVoices.get(midi);
    if (voiceId !== undefined) {
      this.engine.noteOff(voiceId, midi);
      this.activeMidiVoices.delete(midi);
    }
  }

  private handleControlChange(controller: number, value: number): void {
    switch (controller) {
      case 64: {
        // CC64: Sustain Pedal (Damper)
        this.engine.setSustain(value >= 64);
        break;
      }
      case 66: {
        // CC66: Sostenuto Pedal
        this.engine.setSostenuto(value >= 64);
        break;
      }
      case 67: {
        // CC67: Soft Pedal (Una Corda)
        this.engine.setSoft(value >= 64);
        break;
      }
      case 120: // All Sound Off
      case 123: { // All Notes Off (Panic)
        this.panic();
        break;
      }
    }
  }

  public panic(): void {
    for (const [midi, voiceId] of this.activeMidiVoices.entries()) {
      this.engine.noteOff(voiceId, midi);
    }
    this.activeMidiVoices.clear();
    this.engine.panic();
  }
}