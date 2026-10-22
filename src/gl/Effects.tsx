import React from 'react';
import { EffectComposer, Bloom, ChromaticAberration, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';

/**
 * Editorial Post-Processing Pipeline.
 * Subtle, selective bloom, peripheral chromatic aberration,
 * tactile film grain, and edge darkening.
 */
export const Effects: React.FC = () => {
  return (
    <EffectComposer disableNormalPass multisampling={0}>
      <Bloom
        luminanceThreshold={0.82}
        luminanceSmoothing={0.35}
        intensity={0.45}
        mipmapBlur
      />
      <ChromaticAberration
        offset={new THREE.Vector2(0.0014, 0.0014)}
        radialModulation
        modulationOffset={0.25}
      />
      <Noise opacity={0.032} />
      <Vignette eskil={false} offset={0.22} darkness={0.78} />
    </EffectComposer>
  );
};