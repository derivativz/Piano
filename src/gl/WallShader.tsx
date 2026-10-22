import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AudioEngine } from '../audio/engine';
import { TOTAL_KEYS } from '../config';

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uCols[61];
  varying vec2 vUv;

  // Pseudo-random 2D hash for sparse crosshairs
  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  void main() {
    // 1. Barrel Distortion (curved graph paper inside a cylinder)
    vec2 p = vUv - 0.5;
    float r2 = dot(p, p);
    vec2 warpedUv = 0.5 + p * (1.0 + 0.38 * r2);

    // Mouse parallax offset
    warpedUv += (uMouse - 0.5) * 0.035;

    // Boundary check for warped coordinate space
    if (warpedUv.x < 0.0 || warpedUv.x > 1.0 || warpedUv.y < 0.0 || warpedUv.y > 1.0) {
      gl_FragColor = vec4(0.019, 0.019, 0.023, 1.0); // #050506 background
      return;
    }

    // 2. Fine Grid lines (61 horizontal columns matching piano keys, 38 vertical rows)
    vec2 gridScale = vec2(61.0, 38.0);
    vec2 gridCoord = warpedUv * gridScale;
    vec2 gridFract = abs(fract(gridCoord) - 0.5);
    vec2 gridDeriv = fwidth(gridCoord);

    // Antialiased 1px line rendering
    vec2 gridLine = smoothstep(0.5 - gridDeriv * 0.75, 0.5, gridFract);
    float linePattern = max(gridLine.x, gridLine.y);

    // 3. Sparse '+' Crosshair Markers at grid intersections
    vec2 cellId = floor(gridCoord);
    float rnd = hash21(cellId);
    float crosshair = 0.0;
    if (rnd > 0.86) {
      vec2 dToCenter = abs(fract(gridCoord) - 0.5);
      float barX = step(dToCenter.y, 0.04) * step(dToCenter.x, 0.22);
      float barY = step(dToCenter.x, 0.04) * step(dToCenter.y, 0.22);
      crosshair = max(barX, barY);
    }

    // 4. Halftone Dot-Matrix Pattern
    vec2 dotCoord = fract(warpedUv * vec2(122.0, 76.0)) - 0.5;
    float dotDist = length(dotCoord);
    float halftone = smoothstep(0.18, 0.12, dotDist) * 0.14;

    // 5. Sound-Reactive Column Illumination (uCols array for 61 keys)
    int colIndex = int(clamp(floor(warpedUv.x * 61.0), 0.0, 60.0));
    float keyEnergy = 0.0;

    // Unroll lookup safely in GLSL ES 3.0
    for (int i = 0; i < 61; i++) {
      if (i == colIndex) {
        keyEnergy = uCols[i];
        break;
      }
    }

    // Upward propagation ripple wave
    float ripple = sin(warpedUv.y * 30.0 - uTime * 6.0) * 0.5 + 0.5;
    float colGlow = keyEnergy * (1.0 - warpedUv.y * 0.7) * (0.8 + 0.2 * ripple);

    // 6. Base Color Composition
    vec3 baseBg = vec3(0.019, 0.019, 0.023); // #050506
    vec3 gridColor = vec3(0.18, 0.19, 0.22) * 0.45;
    vec3 crossColor = vec3(0.54, 0.55, 0.58) * 0.75;
    vec3 cyanAccent = vec3(0.37, 0.89, 0.83); // #5FE3D3
    vec3 amberAccent = vec3(1.0, 0.70, 0.28); // #FFB347

    // Dynamic color gradient: high velocity shifts toward warm amber
    vec3 activeGlowColor = mix(cyanAccent, amberAccent, clamp(keyEnergy * 1.3 - 0.3, 0.0, 1.0));

    vec3 finalColor = baseBg;
    finalColor += gridColor * linePattern * 0.35;
    finalColor += crossColor * crosshair;
    finalColor += halftone * vec3(0.08, 0.09, 0.11);
    finalColor += activeGlowColor * colGlow * 1.6;

    // 7. Edge Vignette
    float vig = smoothstep(0.95, 0.25, r2 * 1.8);
    finalColor *= vig;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

/**
 * 3D Background Wall Plane with procedural barrel grid and 61-column piano reactive ripples.
 */
export const WallShader: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { size } = useThree();
  const engine = useMemo(() => AudioEngine.getInstance(), []);

  // Persistent smoothed energy buffer to prevent abrupt cutoffs
  const smoothedCols = useMemo(() => new Float32Array(TOTAL_KEYS), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uCols: { value: new Float32Array(TOTAL_KEYS) },
    }),
    [size]
  );

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.ShaderMaterial;

    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uResolution.value.set(state.size.width, state.size.height);

    // Normalize mouse coords: pointer [-1, 1] to [0, 1]
    mat.uniforms.uMouse.value.set(
      (state.pointer.x + 1) * 0.5,
      (state.pointer.y + 1) * 0.5
    );

    // Smooth decay of per-key velocities into GLSL array
    const rawVelocities = engine.perKeyVelocities;
    const decayFactor = Math.exp(-delta * 9.0);

    for (let i = 0; i < TOTAL_KEYS; i++) {
      const target = rawVelocities[i] / 127.0;
      if (target > smoothedCols[i]) {
        smoothedCols[i] = target;
      } else {
        smoothedCols[i] *= decayFactor;
      }
    }

    mat.uniforms.uCols.value = smoothedCols;
  });

  return (
    <mesh ref={meshRef} position={[0, 0, -2.5]}>
      <planeGeometry args={[16, 10]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  );
};