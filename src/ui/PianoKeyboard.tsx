import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import { AudioEngine } from '../audio/engine';
import { KeyboardInputEngine } from '../input/keyboard';
import { MIN_MIDI, MAX_MIDI, TOTAL_KEYS, isBlackKey, midiToNoteName } from '../config';
import { useSettingsStore } from '../state/settings';

interface KeyLayoutInfo {
  readonly midi: number;
  readonly isBlack: boolean;
  readonly whiteIndex: number;
  readonly label: string;
}

/**
 * 61-Key Interactive Grand Piano Component.
 * ZERO React re-renders on note strike.
 * Visual key dip and glow are animated via direct DOM mutations and rAF loops.
 * Supports touch/mouse glissando with vertical velocity sensitivity.
 */
export const PianoKeyboard: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const keyElementsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const activePointerVoices = useRef<Map<number, { midi: number; voiceId: number }>>(new Map());
  const labelMode = useSettingsStore((s) => s.labelMode);

  const engine = useMemo(() => AudioEngine.getInstance(), []);
  const inputEngine = useMemo(() => KeyboardInputEngine.getInstance(), []);

  // Compute key layout structures: 36 white keys, 25 black keys
  const keysInfo = useMemo(() => {
    const list: KeyLayoutInfo[] = [];
    let whiteCount = 0;

    for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
      const black = isBlackKey(midi);
      list.push({
        midi,
        isBlack: black,
        whiteIndex: black ? whiteCount : whiteCount++,
        label: midiToNoteName(midi),
      });
    }
    return list;
  }, []);

  // Build map of computer key labels for active preset
  const keyBindingLabels = useMemo(() => {
    const map = new Map<number, string>();
    const bindings = inputEngine.getBindings();

    for (const [code, binding] of Object.entries(bindings)) {
      if (binding.type === 'note') {
        const cleanKey = code.replace(/^(Key|Digit)/, '');
        map.set(binding.midi, cleanKey);
      }
    }
    return map;
  }, [inputEngine]);

  // Direct DOM key strike visual feedback
  const setKeyVisual = useCallback((midi: number, velocity: number) => {
    const el = keyElementsRef.current.get(midi);
    if (!el) return;

    if (velocity > 0) {
      el.setAttribute('data-active', 'true');
      const norm = velocity / 127;
      // High velocity shifts glow from cyan to amber
      const hue = norm > 0.75 ? '#FFB347' : '#5FE3D3';
      el.style.setProperty('--key-glow', hue);
      el.style.setProperty('--key-intensity', norm.toFixed(2));
    } else {
      el.removeAttribute('data-active');
    }
  }, []);

  // Listen to AudioEngine note events outside React
  useEffect(() => {
    const unsubscribe = engine.subscribe((type, data) => {
      if (type === 'noteOn') {
        const { midi, velocity } = data as { midi: number; velocity: number };
        setKeyVisual(midi, velocity);
      } else if (type === 'noteOff') {
        const { midi } = data as { midi?: number };
        if (midi !== undefined) {
          setKeyVisual(midi, 0);
        }
      } else if (type === 'state') {
        const { panic } = data as { panic?: boolean };
        if (panic) {
          for (const el of keyElementsRef.current.values()) {
            el.removeAttribute('data-active');
          }
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [engine, setKeyVisual]);

  // Pointer interaction: vertical velocity + pointer drag glissando
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement).closest('[data-midi]') as HTMLElement | null;
    if (!target) return;

    e.preventDefault();
    containerRef.current?.setPointerCapture(e.pointerId);

    const midi = Number(target.dataset.midi);
    const rect = target.getBoundingClientRect();
    // Bottom of key = loud (115), top = soft (45)
    const yRatio = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
    const velocity = Math.round(45 + yRatio * 75);

    const voiceId = engine.noteOn(midi, velocity);
    if (voiceId !== -1) {
      activePointerVoices.current.set(e.pointerId, { midi, voiceId });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointerVoices.current.has(e.pointerId)) return;

    const elem = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const keyTarget = elem?.closest('[data-midi]') as HTMLElement | null;
    if (!keyTarget) return;

    const newMidi = Number(keyTarget.dataset.midi);
    const current = activePointerVoices.current.get(e.pointerId);

    if (current && current.midi !== newMidi) {
      engine.noteOff(current.voiceId, current.midi);

      const rect = keyTarget.getBoundingClientRect();
      const yRatio = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
      const velocity = Math.round(45 + yRatio * 75);

      const voiceId = engine.noteOn(newMidi, velocity);
      if (voiceId !== -1) {
        activePointerVoices.current.set(e.pointerId, { midi: newMidi, voiceId });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const current = activePointerVoices.current.get(e.pointerId);
    if (current) {
      engine.noteOff(current.voiceId, current.midi);
      activePointerVoices.current.delete(e.pointerId);
    }
    try {
      containerRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignored
    }
  };

  return (
    <div className="piano-wrapper">
      {/* Manual Zone Range Brackets */}
      <div className="manual-brackets-bar">
        <div className="manual-bracket zone-l" style={{ left: '19.4%', width: '27.7%' }}>
          <span className="bracket-label">MANUAL L (C3–E4)</span>
        </div>
        <div className="manual-bracket zone-u" style={{ left: '38.8%', width: '38.9%' }}>
          <span className="bracket-label">MANUAL U (C4–A5)</span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="piano-keyboard"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {keysInfo.map((k) => {
          const compLabel = keyBindingLabels.get(k.midi);
          const displayLabel = labelMode === 'keys' ? compLabel || '' : labelMode === 'notes' ? k.label : '';

          return (
            <div
              key={k.midi}
              ref={(el) => {
                if (el) keyElementsRef.current.set(k.midi, el);
                else keyElementsRef.current.delete(k.midi);
              }}
              data-midi={k.midi}
              className={`piano-key ${k.isBlack ? 'black-key' : 'white-key'}`}
              style={{
                left: k.isBlack ? `calc(${k.whiteIndex} * (100% / 36) - (100% / 36 * 0.29))` : `calc(${k.whiteIndex} * (100% / 36))`,
                width: k.isBlack ? `calc(100% / 36 * 0.58)` : `calc(100% / 36)`,
              }}
            >
              <div className="key-cap">
                {displayLabel && <span className="key-label">{displayLabel}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};