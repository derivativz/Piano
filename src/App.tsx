import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AudioEngine } from './audio/engine';
import { KeyboardInputEngine } from './input/keyboard';
import { Scene } from './gl/Scene';
import { Stage } from './ui/Stage';
import { Hero } from './ui/Hero';
import { Preloader } from './ui/Preloader';
import { Cursor } from './ui/Cursor';

export type AppPhase = 'preloading' | 'hero' | 'stage';

export const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>('preloading');
  const [loadProgress, setLoadProgress] = useState(0);
  const [isPlayable, setIsPlayable] = useState(false);

  const engine = useMemo(() => AudioEngine.getInstance(), []);
  const inputEngine = useMemo(() => KeyboardInputEngine.getInstance(), []);

  // Unlock Web Audio context and start centre-out sample streaming
  const handleUnlockAndBegin = useCallback(async () => {
    const success = await engine.unlock();
    if (success) {
      if (engine.sampler && engine.sampler.getLoadedCount() === 0) {
        engine.sampler.onLoadProgress = (loaded, total, ready) => {
          const pct = Math.round((loaded / total) * 100);
          setLoadProgress(pct);
          setIsPlayable(ready);
        };
        engine.sampler.loadAllSamples();
      }
    }
  }, [engine]);

  // Initial trigger to boot audio loader
  useEffect(() => {
    handleUnlockAndBegin();
  }, [handleUnlockAndBegin]);

  // Global keydown handler to advance from Hero to Stage
  useEffect(() => {
    const handleKeyDown = () => {
      if (phase === 'preloading' && isPlayable) {
        setPhase('stage');
      } else if (phase === 'hero') {
        setPhase('stage');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, isPlayable]);

  return (
    <div className="app-root">
      {/* Custom Outline Cursor */}
      <Cursor />

      {/* WebGL R3F Background Scene */}
      <Scene />

      {/* Cinematic Phase Flow */}
      {phase === 'preloading' && (
        <Preloader
          progressPercent={loadProgress}
          isPlayable={isPlayable}
          onEnter={() => setPhase('stage')}
        />
      )}

      {phase === 'hero' && (
        <Hero onBegin={() => setPhase('stage')} />
      )}

      {phase === 'stage' && (
        <Stage />
      )}
    </div>
  );
};