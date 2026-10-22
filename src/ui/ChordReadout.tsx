import React, { useState, useEffect, useMemo } from 'react';
import { AudioEngine } from '../audio/engine';
import { detectChord } from '../input/chords';

/**
 * Top-Center Editorial HUD Readout.
 * Displays real-time chord detection (>=3 held notes) or immediate note name.
 */
export const ChordReadout: React.FC = () => {
  const engine = useMemo(() => AudioEngine.getInstance(), []);
  const [activeNotes, setActiveNotes] = useState<number[]>([]);

  useEffect(() => {
    const held = new Set<number>();

    const unsubscribe = engine.subscribe((type, data) => {
      if (type === 'noteOn') {
        const { midi } = data as { midi: number };
        held.add(midi);
        setActiveNotes(Array.from(held));
      } else if (type === 'noteOff') {
        const { midi } = data as { midi?: number };
        if (midi !== undefined) {
          held.delete(midi);
          setActiveNotes(Array.from(held));
        }
      } else if (type === 'state') {
        const { panic } = data as { panic?: boolean };
        if (panic) {
          held.clear();
          setActiveNotes([]);
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [engine]);

  const chordText = useMemo(() => {
    if (activeNotes.length === 0) return 'READY';
    return detectChord(activeNotes);
  }, [activeNotes]);

  return (
    <div className="chord-readout-hud" aria-live="polite">
      <div className="hud-brackets">[</div>
      <div className="chord-display-text">{chordText}</div>
      <div className="hud-brackets">]</div>
    </div>
  );
};