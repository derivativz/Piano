import React, { useMemo } from 'react';
import * as THREE from 'three';
import { BRAND } from '../config';

// 5x7 bitmap matrix definitions for 5-letter brand IVORY
const GLYPHS: Record<string, number[]> = {
  I: [
    1, 1, 1, 1, 1,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    1, 1, 1, 1, 1,
  ],
  V: [
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    0, 1, 0, 1, 0,
    0, 0, 1, 0, 0,
  ],
  O: [
    0, 1, 1, 1, 0,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    0, 1, 1, 1, 0,
  ],
  R: [
    1, 1, 1, 1, 0,
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    1, 1, 1, 1, 0,
    1, 0, 1, 0, 0,
    1, 0, 0, 1, 0,
    1, 0, 0, 0, 1,
  ],
  Y: [
    1, 0, 0, 0, 1,
    1, 0, 0, 0, 1,
    0, 1, 0, 1, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 1, 0, 0,
  ],
};

const wordmarkVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const wordmarkFragmentShader = `
  uniform sampler2D uTexture;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uTexture, vUv);
    if (tex.r < 0.1) {
      discard;
    }

    // LED block gutter lines: cut 1px dark lines through chunky pixel squares
    vec2 pixelGrid = fract(vUv * vec2(29.0, 7.0));
    float gutter = step(0.12, pixelGrid.x) * step(0.12, pixelGrid.y);

    vec3 blockColor = vec3(0.95, 0.94, 0.92); // Crisp frosted ivory
    gl_FragColor = vec4(blockColor * gutter, 1.0);
  }
`;

/**
 * 3D Mesh rendering the brand wordmark as chunky 8-bit LED pixel blocks.
 * Placed behind the glass shard so the slab can refract and disperse its typography.
 */
export const PixelWordmark: React.FC = () => {
  const texture = useMemo(() => {
    // 5 letters * 5 cols + 4 gap cols = 29 cols wide by 7 rows high
    const width = 29;
    const height = 7;
    const data = new Uint8Array(width * height * 4);

    const letters = BRAND.split('');
    let startX = 0;

    for (let l = 0; l < letters.length; l++) {
      const char = letters[l];
      const glyph = GLYPHS[char] || GLYPHS['I'];

      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 5; x++) {
          const pixelVal = glyph[y * 5 + x];
          // Flip Y for WebGL texture coordinate orientation
          const flippedY = 6 - y;
          const texX = startX + x;
          const index = (flippedY * width + texX) * 4;

          const intensity = pixelVal === 1 ? 255 : 0;
          data[index] = intensity;
          data[index + 1] = intensity;
          data[index + 2] = intensity;
          data[index + 3] = 255;
        }
      }
      startX += 6; // 5 columns + 1 gutter column
    }

    const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
    }),
    [texture]
  );

  return (
    <mesh position={[0, 0.45, -1.1]} scale={[4.6, 1.1, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        vertexShader={wordmarkVertexShader}
        fragmentShader={wordmarkFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
};