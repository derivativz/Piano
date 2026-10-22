import React, { useState, useEffect, useMemo } from 'react';
import { AudioEngine } from '../audio/engine';
import { KeyboardInputEngine } from '../input/keyboard';
import { PianoKeyboard } from './PianoKeyboard';
import { NoteRain } from './NoteRain';
import { ChordReadout } from './ChordReadout';
import { SettingsDrawer } from './SettingsDrawer';
import { Footer } from './Footer';
import { BRAND } from '../config';

export const Stage: React.FC = () => {
  const engine = useMemo(() => AudioEngine.getInstance(), []);
  const inputEngine = useMemo(() => KeyboardInputEngine.getInstance(), []);

  const [activeNotesCount, setActiveNotesCount] = useState(0);
  const [latencyMs, setLatencyMs] = useState(0);
  const [isSustain, setIsSustain] = useState(false);
  const [isSoft, setIsSoft] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    setLatencyMs(engine.getSystemLatencyMs());

    const unsubscribe = engine.subscribe((type, data) => {
      if (type === 'pedal') {
        const { type: pedalType, down } = data as { type: string; down: boolean };
        if (pedalType === 'sustain') setIsSustain(down);
        if (pedalType === 'soft') setIsSoft(down);
      }
    });

    if (engine.sampler) {
      engine.sampler.onVoiceCountChange = (count) => setActiveNotesCount(count);
    }

    return () => {
      unsubscribe();
    };
  }, [engine]);

  return (
    <main className="stage-container">
      <header className="stage-header">
        <div className="brand-group">
          <div className="brand-glyph" aria-hidden="true">
            <span className="glyph-cell" />
            <span className="glyph-cell active" />
            <span className="glyph-cell" />
          </div>
          <span className="brand-title">{BRAND}</span>
          <span className="brand-subtitle">STUDIO</span>
        </div>

        <ChordReadout />

        <div className="header-actions">
          <div className="hud-metric">
            <span className="metric-label">VOICES</span>
            <span className="metric-value">{activeNotesCount}</span>
          </div>
          <button
            type="button"
            className="action-pill"
            onClick={() => setIsSettingsOpen(true)}
            title="Open Settings Drawer"
          >
            SETTINGS
          </button>
          <button
            type="button"
            className="action-pill"
            onClick={() => inputEngine.panic()}
            title="Panic / Silence All Notes (Escape)"
          >
            PANIC [ESC]
          </button>
        </div>
      </header>

      <section className="stage-viewport">
        <div className="viewport-decor">
          <div className="crosshair ch-tl" />
          <div className="crosshair ch-tr" />
          <div className="crosshair ch-bl" />
          <div className="crosshair ch-br" />
          <div className="play-instruction">
            <span>Play with keyboard: <strong>Z–/</strong> (Lower Manual C3–E4) · <strong>Q–\</strong> (Upper Manual C4–A5)</span>
            <span className="sub-instruction">Hold <strong>Space</strong> for Sustain · <strong>Shift</strong> for Accent (+24 Vel) · <strong>Alt</strong> for Octave</span>
          </div>
        </div>
      </section>

      <footer className="stage-footer">
        <NoteRain />
        <PianoKeyboard />
        <Footer onOpenSettings={() => setIsSettingsOpen(true)} />
      </footer>

      <SettingsDrawer isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </main>
  );
};