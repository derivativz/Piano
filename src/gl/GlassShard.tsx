import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { AudioEngine } from '../audio/engine';

/**
 * 3D Floating Beveled Glass Monolith.
 * Features realistic optical refraction, chromatic dispersion fringes,
 * rotational drift, and impulse excitation driven by piano performance.
 */
export const GlassShard: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<any>(null);

  // Dynamic physics impulses
  const rotationalVelocity = useRef({ x: 0, y: 0, z: 0 });
  const aberrationIntensity = useRef(0.65);
  const targetColor = useRef(new THREE.Color('#5FE3D3'));

  useEffect(() => {
    const engine = AudioEngine.getInstance();
    const unsubscribe = engine.subscribe((type, data) => {
      if (type === 'noteOn') {
        const { velocity } = data as { velocity: number };
        const norm = velocity / 127;

        // Note strike torque impulse
        rotationalVelocity.current.x += (Math.random() - 0.5) * 0.08 * norm;
        rotationalVelocity.current.y += (Math.random() - 0.5) * 0.12 * norm;
        rotationalVelocity.current.z += (Math.random() - 0.5) * 0.06 * norm;

        // Chromatic aberration spike
        aberrationIntensity.current = Math.min(0.65 + norm * 0.9, 1.8);

        // Color shift: low velocity -> teal, high velocity -> amber
        const hex = norm > 0.7 ? '#FFB347' : '#5FE3D3';
        targetColor.current.set(hex);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // 1. Idle sinusoidal floating drift
    const t = state.clock.elapsedTime;
    const idleY = Math.sin(t * 0.8) * 0.08;
    const idleRotZ = Math.sin(t * 0.5) * 0.04;

    // 2. Mouse cursor tilt parallax
    const mouseX = state.pointer.x * 0.25;
    const mouseY = state.pointer.y * 0.2;

    // 3. Integrate rotational impulses with friction damping
    rotationalVelocity.current.x *= Math.exp(-delta * 3.5);
    rotationalVelocity.current.y *= Math.exp(-delta * 3.5);
    rotationalVelocity.current.z *= Math.exp(-delta * 3.5);

    groupRef.current.position.y = 0.35 + idleY;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      -mouseY + rotationalVelocity.current.x,
      0.08
    );
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      mouseX + rotationalVelocity.current.y,
      0.08
    );
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      idleRotZ + rotationalVelocity.current.z,
      0.08
    );

    // 4. Smooth decay of chromatic aberration
    aberrationIntensity.current = THREE.MathUtils.lerp(
      aberrationIntensity.current,
      0.65,
      delta * 4.0
    );

    if (materialRef.current) {
      materialRef.current.chromaticAberration = aberrationIntensity.current;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.35, 0]}>
      {/* Elongated beveled slab resembling a crystal piano key */}
      <RoundedBox args={[3.6, 1.15, 0.35]} radius={0.06} smoothness={4}>
        <MeshTransmissionMaterial
          ref={materialRef}
          backside
          samples={6}
          resolution={512}
          transmission={1.0}
          roughness={0.03}
          ior={1.44}
          thickness={1.15}
          chromaticAberration={0.65}
          anisotropicBlur={0.25}
          distortion={0.3}
          distortionScale={0.4}
          temporalDistortion={0.12}
          attenuationDistance={1.4}
          attenuationColor="#ffffff"
          color="#f4f5f8"
        />
      </RoundedBox>
    </group>
  );
};