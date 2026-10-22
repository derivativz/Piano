import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSettingsStore } from '../state/settings';
import { AudioEngine } from '../audio/engine';
import { KeyboardInputEngine, ShiftPairingMode } from '../input/keyboard';
import { MidiManager, MidiDeviceState } from '../input/midi';
import { BUILTIN_PRESETS } from '../input/presets';
import { KeyBinding, NoteBinding } from '../input/bindings';
import { MacKeyboardMap } from './MacKeyboardMap';
import { Knob } from './Knob';
import { ReverbPresetName } from '../audio/reverb';
import { MIN_MIDI, MAX_MIDI, midiToNoteName } from '../config';

type TabType = 'Keys' | 'Sound' | 'Performance' | 'System';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabType>('Sound');
  const store = useSettingsStore();

  const engine = useMemo(() => AudioEngine.getInstance(), []);
  const inputEngine = useMemo(() => KeyboardInputEngine.getInstance(), []);
  const midiManager = useMemo(() => MidiManager.getInstance(), []);

  // Mapping editor state
  const [currentBindings, setCurrentBindings] = useState<Record<string, KeyBinding>>(
    () => ({ ...inputEngine.getBindings() })
  );
  const [selectedKey, setSelectedKey] = useState<string | null>('KeyQ');
  const [undoStack, setUndoStack] = useState<Record<string, KeyBinding>[]>([]);
  const [redoStack, setRedoStack] = useState<Record<string, KeyBinding>[]>([]);

  // System Rollover Tester & MIDI Status
  const [simultaneousKeys, setSimultaneousKeys] = useState(0);
  const [maxRollover, setMaxRollover] = useState(0);
  const [midiDevices, setMidiDevices] = useState<readonly MidiDeviceState[]>([]);
  const [isMidiSupported, setIsMidiSupported] = useState(false);

  useEffect(() => {
    engine.applySettings(store);
  }, [engine, store]);

  useEffect(() => {
    const unsub = midiManager.subscribe((devices, supported) => {
      setMidiDevices(devices);
      setIsMidiSupported(supported);
    });
    return () => unsub();
  }, [midiManager]);

  const updateBindings = useCallback(
    (newBindings: Record<string, KeyBinding>) => {
      setUndoStack((prev) => [...prev.slice(-19), currentBindings]);
      setRedoStack([]);
      setCurrentBindings(newBindings);
      inputEngine.setBindings(newBindings);
    },
    [currentBindings, inputEngine]
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [...prev, currentBindings]);
    setUndoStack((prev) => prev.slice(0, -1));
    setCurrentBindings(previous);
    inputEngine.setBindings(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [...prev, currentBindings]);
    setRedoStack((prev) => prev.slice(0, -1));
    setCurrentBindings(next);
    inputEngine.setBindings(next);
  };

  useEffect(() => {
    if (activeTab !== 'System') return;
    const currentlyPressed = new Set<string>();

    const onDown = (e: KeyboardEvent) => {
      currentlyPressed.add(e.code);
      const count = currentlyPressed.size;
      setSimultaneousKeys(count);
      setMaxRollover((m) => Math.max(m, count));
    };

    const onUp = (e: KeyboardEvent) => {
      currentlyPressed.delete(e.code);
      setSimultaneousKeys(currentlyPressed.size);
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [activeTab]);

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(currentBindings, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'ivory-layout.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (typeof parsed === 'object' && parsed !== null) {
          updateBindings(parsed);
        }
      } catch {
        alert('Invalid JSON layout file.');
      }
    };
    reader.readAsText(file);
  };

  if (!isOpen) return null;

  return (
    <aside className="settings-drawer-backdrop" onClick={onClose}>
      <div className="settings-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-tabs">
            {(['Sound', 'Performance', 'Keys', 'System'] as TabType[]).map((tab) => (
              <button
                type="button"
                key={tab}
                className={`drawer-tab-btn ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <button type="button" className="drawer-close-btn" onClick={onClose} title="Close Settings">
            ✕
          </button>
        </div>

        <div className="drawer-body">
          {activeTab === 'Sound' && (
            <div className="sound-tab-grid">
              <div className="knob-group">
                <span className="group-title">MASTER & ROOM</span>
                <div className="knobs-row">
                  <Knob
                    label="MASTER"
                    value={store.masterVolume}
                    min={0}
                    max={1}
                    step={0.01}
                    defaultValue={0.8}
                    onChange={store.setMasterVolume}
                  />
                  <Knob
                    label="ROOM MIX"
                    value={store.roomMix}
                    min={0}
                    max={0.8}
                    step={0.01}
                    defaultValue={0.18}
                    onChange={store.setRoomMix}
                  />
                  <div className="selector-field">
                    <label className="field-label">ROOM TYPE</label>
                    <select
                      value={store.reverbPreset}
                      onChange={(e) => store.setReverbPreset(e.target.value as ReverbPresetName)}
                      className="field-select"
                    >
                      <option value="Dry">Dry (No Reverb)</option>
                      <option value="Studio">Studio (0.9s)</option>
                      <option value="Hall">Hall (2.2s)</option>
                      <option value="Cathedral">Cathedral (4.5s)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="knob-group">
                <span className="group-title">TIMBRE & SPACE</span>
                <div className="knobs-row">
                  <Knob
                    label="BRIGHTNESS"
                    value={store.brightnessDb}
                    min={-6}
                    max={6}
                    step={0.5}
                    unit="dB"
                    defaultValue={0}
                    onChange={store.setBrightnessDb}
                  />
                  <Knob
                    label="WARMTH"
                    value={store.warmthDb}
                    min={-6}
                    max={6}
                    step={0.5}
                    unit="dB"
                    defaultValue={0}
                    onChange={store.setWarmthDb}
                  />
                  <Knob
                    label="STEREO WIDTH"
                    value={store.stereoWidth}
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    defaultValue={1.1}
                    onChange={store.setStereoWidth}
                  />
                </div>
              </div>

              <div className="knob-group">
                <span className="group-title">ACOUSTIC BEHAVIOR</span>
                <div className="knobs-row">
                  <Knob
                    label="DYNAMICS"
                    value={store.dynamicsExponent}
                    min={1.2}
                    max={2.4}
                    step={0.05}
                    defaultValue={1.7}
                    onChange={store.setDynamicsExponent}
                  />
                  <Knob
                    label="DAMPER RELEASE"
                    value={store.releaseMultiplier}
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    defaultValue={1.0}
                    onChange={store.setReleaseMultiplier}
                  />
                  <Knob
                    label="RESONANCE"
                    value={store.sympatheticResonance}
                    min={0}
                    max={1.0}
                    step={0.05}
                    defaultValue={0.3}
                    onChange={store.setSympatheticResonance}
                  />
                  <Knob
                    label="PEDAL DEPTH"
                    value={store.pedalDepth}
                    min={0}
                    max={1.0}
                    step={0.02}
                    defaultValue={1.0}
                    onChange={store.setPedalDepth}
                  />
                </div>
              </div>

              <div className="toggles-row">
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={store.humanise}
                    onChange={(e) => store.setHumanise(e.target.checked)}
                  />
                  <span>HUMANISE (MICRO-DETUNE & VELOCITY)</span>
                </label>
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={store.mechanics}
                    onChange={(e) => store.setMechanics(e.target.checked)}
                  />
                  <span>KEY-OFF MECHANICS NOISE</span>
                </label>
              </div>
            </div>
          )}

          {activeTab === 'Performance' && (
            <div className="performance-tab">
              <div className="config-card">
                <h3>DYNAMIC RESPONSE</h3>
                <div className="config-item">
                  <label>Base Key Velocity: {inputEngine.baseVelocity}</label>
                  <input
                    type="range"
                    min="40"
                    max="127"
                    value={inputEngine.baseVelocity}
                    onChange={(e) => {
                      inputEngine.baseVelocity = Number(e.target.value);
                    }}
                  />
                </div>
                <div className="config-item">
                  <label>Accent Velocity Boost: +{inputEngine.accentAmount}</label>
                  <input
                    type="range"
                    min="10"
                    max="40"
                    value={inputEngine.accentAmount}
                    onChange={(e) => {
                      inputEngine.accentAmount = Number(e.target.value);
                    }}
                  />
                </div>
              </div>

              <div className="config-card">
                <h3>KEY LABELS & SHIFT PAIRING</h3>
                <div className="config-item">
                  <label>Keycap Display Labels:</label>
                  <select
                    value={store.labelMode}
                    onChange={(e) => store.setLabelMode(e.target.value as 'keys' | 'notes' | 'none')}
                    className="field-select"
                  >
                    <option value="keys">Computer Keys (e.g. Q, W, E)</option>
                    <option value="notes">Piano Notes (e.g. C4, D4)</option>
                    <option value="none">Blank Keycaps</option>
                  </select>
                </div>
                <div className="config-item">
                  <label>Hand-Aware Shift Pairing (Preset B):</label>
                  <select
                    value={inputEngine.shiftPairing}
                    onChange={(e) => {
                      inputEngine.shiftPairing = e.target.value as ShiftPairingMode;
                    }}
                    className="field-select"
                  >
                    <option value="same-side">Same-Side (Left Shift = Left Keys, Right = Right)</option>
                    <option value="cross-side">Cross-Side (Typist Style)</option>
                    <option value="either">Either Shift Sharpens Any Key</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'Keys' && (
            <div className="keys-tab">
              <div className="preset-selector-bar">
                <span className="preset-label">PRESET:</span>
                {BUILTIN_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.id}
                    className={`preset-pill ${store.activePresetId === preset.id ? 'active' : ''}`}
                    onClick={() => {
                      store.setActivePresetId(preset.id);
                      inputEngine.loadPresetById(preset.id);
                      setCurrentBindings({ ...inputEngine.getBindings() });
                    }}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <MacKeyboardMap
                bindings={currentBindings}
                selectedCode={selectedKey}
                onSelectKey={(code) => setSelectedKey(code)}
              />

              {selectedKey && (
                <div className="key-inspector">
                  <div className="inspector-header">
                    <h4>KEY CONFIG: {selectedKey}</h4>
                    <button
                      type="button"
                      className="clear-key-btn"
                      onClick={() => {
                        const copy = { ...currentBindings };
                        delete copy[selectedKey];
                        updateBindings(copy);
                      }}
                    >
                      Clear Binding
                    </button>
                  </div>

                  <div className="inspector-fields">
                    <label>Assigned Type:</label>
                    <select
                      value={currentBindings[selectedKey]?.type || 'unbound'}
                      onChange={(e) => {
                        const val = e.target.value;
                        const copy = { ...currentBindings };
                        if (val === 'unbound') {
                          delete copy[selectedKey];
                        } else if (val === 'note') {
                          copy[selectedKey] = { type: 'note', midi: 60 };
                        } else if (val === 'action') {
                          copy[selectedKey] = { type: 'action', action: 'sustain' };
                        }
                        updateBindings(copy);
                      }}
                      className="field-select"
                    >
                      <option value="unbound">Unbound</option>
                      <option value="note">Single Note</option>
                      <option value="chord">Chord</option>
                      <option value="action">Action / Pedal</option>
                    </select>

                    {currentBindings[selectedKey]?.type === 'note' && (
                      <div className="note-picker-field">
                        <label>Target MIDI Pitch ({midiToNoteName((currentBindings[selectedKey] as NoteBinding).midi)}):</label>
                        <input
                          type="range"
                          min={MIN_MIDI}
                          max={MAX_MIDI}
                          value={(currentBindings[selectedKey] as NoteBinding).midi}
                          onChange={(e) => {
                            const copy = { ...currentBindings };
                            copy[selectedKey] = {
                              ...(copy[selectedKey] as NoteBinding),
                              midi: Number(e.target.value),
                            };
                            updateBindings(copy);
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mapping-tools-bar">
                <button type="button" className="tool-btn" onClick={handleUndo} disabled={undoStack.length === 0}>
                  Undo
                </button>
                <button type="button" className="tool-btn" onClick={handleRedo} disabled={redoStack.length === 0}>
                  Redo
                </button>
                <button type="button" className="tool-btn" onClick={handleExportJson}>
                  Export JSON
                </button>
                <label className="tool-btn file-upload-label">
                  Import JSON
                  <input type="file" accept=".json" onChange={handleImportJson} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'System' && (
            <div className="system-tab">
              <div className="system-card">
                <h3>HARDWARE LATENCY</h3>
                <div className="system-metric-value">{engine.getSystemLatencyMs()} ms</div>
                <p className="system-subtext">Base audio context and hardware output buffer roundtrip.</p>
              </div>

              <div className="system-card">
                <h3>KEY ROLLOVER TESTER</h3>
                <div className="rollover-counter">
                  Held: {simultaneousKeys} | Peak Simultaneous Keys: <strong>{maxRollover}</strong>
                </div>
                <p className="system-subtext">
                  Press as many keys as possible simultaneously to test your keyboard matrix limit.
                </p>
              </div>

              <div className="system-card">
                <h3>EXTERNAL MIDI HARDWARE</h3>
                {!isMidiSupported ? (
                  <p className="system-subtext warning-text">
                    Web MIDI API is not supported in this browser (e.g. Safari). Use Chromium or Firefox for USB MIDI controllers.
                  </p>
                ) : midiDevices.length === 0 ? (
                  <p className="system-subtext">No external MIDI devices detected. Plug in a USB/Bluetooth MIDI keyboard.</p>
                ) : (
                  <div className="midi-device-list">
                    {midiDevices.map((dev) => (
                      <div key={dev.id} className="midi-device-item">
                        <span className="device-dot connected" />
                        <span className="device-name">{dev.name}</span>
                        <span className="device-mfr">({dev.manufacturer})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="system-card">
                <h3>SAMPLES & ATTRIBUTION</h3>
                <p className="system-subtext">
                  Piano samples: <strong>Salamander Grand Piano</strong> by Alexander Holm, CC BY 3.0.
                </p>
                <p className="system-subtext">Lossless 48 kHz stereo decodes via Web Audio API.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};