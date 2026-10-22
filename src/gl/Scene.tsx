import React, { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { WallShader } from './WallShader';
import { PixelWordmark } from './PixelWordmark';
import { GlassShard } from './GlassShard';
import { Effects } from './Effects';

/**
 * Fullscreen WebGL Canvas Layer.
 * Renders behind the DOM UI with performance scaling and tab-pause detection.
 */
export const Scene: React.FC = () => {
  const [dpr, setDpr] = useState(1.5);
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  return (
    <div className="webgl-canvas-container" aria-hidden="true">
      <Canvas
        frameloop={isTabVisible ? 'always' : 'never'}
        camera={{ position: [0, 0, 4.8], fov: 44 }}
        dpr={dpr}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
        }}
      >
        <PerformanceMonitor
          onIncline={() => setDpr(1.75)}
          onDecline={() => setDpr(1.0)}
        />

        {/* Studio Lighting via Procedural Lightformers (Zero HDR downloads) */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 4, -0.6, 0]}>
            <Lightformer
              form="rect"
              intensity={3.5}
              color="#5fe3d3"
              position={[-4, 2, -1]}
              scale={[5, 2, 1]}
            />
            <Lightformer
              form="rect"
              intensity={4.0}
              color="#ffffff"
              position={[0, 4, 2]}
              scale={[8, 3, 1]}
            />
            <Lightformer
              form="rect"
              intensity={2.5}
              color="#ffb347"
              position={[4, -1, 0]}
              scale={[4, 2, 1]}
            />
          </group>
        </Environment>

        <Suspense fallback={null}>
          <WallShader />
          <PixelWordmark />
          <GlassShard />
          <Effects />
        </Suspense>
      </Canvas>
    </div>
  );
};