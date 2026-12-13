import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { QualityPreset } from '../../core/game-state/types';

export const CinematicPostProcessing: React.FC<{ quality: QualityPreset }> = ({ quality }) => {
  const { gl, scene, camera, size } = useThree();

  const composer = useMemo(() => {
    if (quality === 'low') return null;
    const comp = new EffectComposer(gl);
    comp.setSize(size.width, size.height);
    comp.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'high' ? 2 : 1.5));

    const renderPass = new RenderPass(scene, camera);
    comp.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      quality === 'high' ? 0.34 : 0.24,
      0.55,
      0.86
    );
    comp.addPass(bloomPass);

    const outputPass = new OutputPass();
    comp.addPass(outputPass);
    return comp;
  }, [gl, scene, camera, quality, size.width, size.height]);

  useEffect(() => {
    return () => {
      composer?.dispose();
    };
  }, [composer]);

  useFrame(() => {
    if (composer) {
      composer.render();
    }
  }, quality === 'low' ? 0 : 1);

  return null;
};

export const FlickeringCandle: React.FC<{
  position: [number, number, number];
  scale?: number;
  withLight?: boolean;
  lightIntensity?: number;
}> = ({ position, scale = 1, withLight = true, lightIntensity = 2.8 }) => {
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const phase = useMemo(() => (position[0] * 3.1 + position[2] * 1.7) % 6.28, [position]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const flicker = 1 + Math.sin(t * 7.5 + phase) * 0.1 + Math.cos(t * 13 + phase) * 0.06;
    if (flameRef.current) {
      flameRef.current.scale.set(1, flicker, 1);
    }
    if (lightRef.current) {
      lightRef.current.intensity = lightIntensity * flicker;
    }
  });

  return (
    <group position={position} scale={scale}>
      <mesh castShadow>
        <cylinderGeometry args={[0.045, 0.055, 0.42, 10]} />
        <meshStandardMaterial color="#e6dcc6" roughness={0.75} />
      </mesh>
      <mesh ref={flameRef} position={[0, 0.27, 0]}>
        <coneGeometry args={[0.032, 0.11, 8]} />
        <meshStandardMaterial color="#ffcf70" emissive="#ff9f2e" emissiveIntensity={3.2} toneMapped={false} />
      </mesh>
      {withLight && (
        <pointLight ref={lightRef} position={[0, 0.34, 0]} color="#ffb85c" intensity={lightIntensity} distance={11} decay={2} />
      )}
    </group>
  );
};

export const VolumetricBeam: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  height?: number;
  radius?: number;
  opacity?: number;
}> = ({ position, rotation = [0, 0, 0], color = '#d6c198', height = 10, radius = 2.4, opacity = 0.065 }) => {
  return (
    <mesh position={position} rotation={rotation}>
      <coneGeometry args={[radius, height, 18, 1, true]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

export const WallBrazier: React.FC<{
  position: [number, number, number];
  intensity?: number;
}> = ({ position, intensity = 3.6 }) => {
  const lightRef = useRef<THREE.PointLight>(null);
  const phase = useMemo(() => (position[0] + position[2]) * 1.9, [position]);

  useFrame((state) => {
    if (lightRef.current) {
      const t = state.clock.elapsedTime;
      lightRef.current.intensity = intensity * (1 + Math.sin(t * 6.5 + phase) * 0.12);
    }
  });

  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.28, 0.14, 0.35, 8]} />
        <meshStandardMaterial color="#1f2024" metalness={0.78} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color="#ff9d2e" emissive="#ff7714" emissiveIntensity={3} toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.45, 0]} color="#ff9c3b" intensity={intensity} distance={14} decay={2} />
    </group>
  );
};
