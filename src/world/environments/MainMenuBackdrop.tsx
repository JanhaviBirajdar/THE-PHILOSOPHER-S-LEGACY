import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { WizardCharacterModel } from '../../characters/player/WizardCharacterModel';
import { useGameStore } from '../../core/game-state/useGameStore';
import { getCobbleTexture, getStoneTexture, getWoodTexture } from '../materials/ProceduralTextures';
import { FlickeringCandle, VolumetricBeam, WallBrazier } from '../materials/CinematicAtmosphere';

interface MainMenuBackdropProps {
  showCharacterPreview: boolean;
}

export const MainMenuBackdrop: React.FC<MainMenuBackdropProps> = ({ showCharacterPreview }) => {
  const customization = useGameStore((s) => s.customization);
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const quality = useGameStore((s) => s.settings.quality);

  const cobbleTex = useMemo(() => getCobbleTexture(8, 8), []);
  const stoneTex = useMemo(() => getStoneTexture(3, 4, '#3c3e45'), []);
  const woodTex = useMemo(() => getWoodTexture(2, 3, '#382417'), []);

  const camLookRef = useRef(new THREE.Vector3(0, 1.8, 0));

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const targetPos = showCharacterPreview
      ? new THREE.Vector3(1.55, 1.55, 3.85)
      : new THREE.Vector3(Math.sin(t * 0.12) * 0.65, 2.25, 8.6);
    const targetLook = showCharacterPreview
      ? new THREE.Vector3(0.45, 1.05, 0)
      : new THREE.Vector3(0, 2.1, -3);

    state.camera.position.lerp(targetPos, 0.05);
    camLookRef.current.lerp(targetLook, 0.05);
    state.camera.lookAt(camLookRef.current);
  });

  const sparkleCount = quality === 'low' ? 24 : quality === 'medium' ? 55 : 95;

  return (
    <group>
      <color attach="background" args={['#07080d']} />
      <fogExp2 attach="fog" args={['#0b0d14', 0.055]} />
      <ambientLight intensity={0.26} color="#7c8da8" />
      <directionalLight position={[-10, 18, 6]} intensity={0.95} color="#a9bddc" castShadow={quality !== 'low'} />

      {/* Damp Cobblestone Courtyard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[42, 42]} />
        <meshStandardMaterial
          map={cobbleTex.map}
          bumpMap={cobbleTex.bumpMap}
          bumpScale={0.04}
          roughness={0.45}
          metalness={0.12}
        />
      </mesh>

      {/* Carved Stone Dais */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.9, 0.16, 32]} />
        <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
      </mesh>

      {showCharacterPreview ? (
        <group position={[0, 0.14, 0]}>
          <WizardCharacterModel
            customization={customization}
            equippedWandId={equippedWandId ?? 'wand_silverwood'}
            previewMode
          />
          <FlickeringCandle position={[-1.4, 1.1, 0.6]} lightIntensity={3.5} />
          <FlickeringCandle position={[1.4, 1.1, 0.6]} lightIntensity={3.5} />
        </group>
      ) : (
        <group>
          {/* Monumental Gothic Castle Archway Behind */}
          <group position={[0, 0, -4.5]}>
            {/* Left & Right Stone Buttress Columns */}
            <mesh position={[-2.6, 3.4, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.2, 6.8, 1.3]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.88} />
            </mesh>
            <mesh position={[2.6, 3.4, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.2, 6.8, 1.3]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.88} />
            </mesh>
            {/* Gothic Arch Lintel */}
            <mesh position={[0, 6.4, 0]} castShadow>
              <boxGeometry args={[6.8, 1.2, 1.4]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.88} />
            </mesh>
            {/* Heavy Oak Castle Doors (Slightly Ajar) */}
            <mesh position={[-0.95, 2.5, -0.15]} rotation={[0, 0.14, 0]} castShadow>
              <boxGeometry args={[1.9, 5.0, 0.2]} />
              <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.78} />
            </mesh>
            <mesh position={[0.95, 2.5, -0.15]} rotation={[0, -0.14, 0]} castShadow>
              <boxGeometry args={[1.9, 5.0, 0.2]} />
              <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.78} />
            </mesh>

            {/* Distant Castle Towers Flanking */}
            <mesh position={[-7.5, 6, -5]} castShadow>
              <cylinderGeometry args={[1.9, 2.2, 14, 12]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.9} />
            </mesh>
            <mesh position={[-7.5, 14.8, -5]}>
              <coneGeometry args={[2.3, 4.2, 12]} />
              <meshStandardMaterial color="#181b24" roughness={0.85} />
            </mesh>
            <mesh position={[7.5, 6.5, -5.5]} castShadow>
              <cylinderGeometry args={[2.0, 2.3, 15, 12]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.9} />
            </mesh>
            <mesh position={[7.5, 15.8, -5.5]}>
              <coneGeometry args={[2.4, 4.4, 12]} />
              <meshStandardMaterial color="#181b24" roughness={0.85} />
            </mesh>

            {/* Iron Torch Braziers & Warm Interior Glow */}
            <WallBrazier position={[-1.85, 2.1, 0.85]} intensity={4.8} />
            <WallBrazier position={[1.85, 2.1, 0.85]} intensity={4.8} />
            <pointLight position={[0, 2.4, -1.2]} color="#ffaa45" intensity={6} distance={14} decay={2} />
          </group>

          {/* Moonlight Shaft & Floating Wax Candles */}
          <VolumetricBeam position={[-2.5, 6.2, -1]} rotation={[0.2, 0, -0.25]} color="#9ab3d8" height={12} radius={3.0} opacity={0.055} />
          <FlickeringCandle position={[-2.8, 2.3, 1.5]} lightIntensity={2.2} />
          <FlickeringCandle position={[2.8, 2.6, 1.2]} lightIntensity={2.2} />
          <FlickeringCandle position={[-1.9, 3.1, -1.8]} withLight={false} />
          <FlickeringCandle position={[1.9, 3.3, -1.9]} withLight={false} />
        </group>
      )}

      <Sparkles count={sparkleCount} scale={[14, 6, 12]} position={[0, 2.5, -1]} size={1.6} speed={0.22} color="#e5c17b" />
    </group>
  );
};
