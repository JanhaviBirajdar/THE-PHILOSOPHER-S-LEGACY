import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { CapsuleCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { useGameStore } from '../../core/game-state/useGameStore';
import { getClothTexture } from '../../world/materials/ProceduralTextures';

interface NpcCharacterProps {
  id: string;
  name: string;
  title: string;
  position: [number, number, number];
  rotationY?: number;
  robeColor: string;
  accentColor: string;
  hairColor: string;
  skinTone?: string;
  hasOwlConstruct?: boolean;
  interactLabel: string;
  onInteract: () => void;
}

export const NpcCharacter: React.FC<NpcCharacterProps> = ({
  id,
  name,
  title,
  position,
  rotationY = 0,
  robeColor,
  accentColor,
  hairColor,
  skinTone = '#dfb799',
  hasOwlConstruct = false,
  interactLabel,
  onInteract,
}) => {
  const isSpeaking = useGameStore((s) => s.activeDialogue?.npcId === id);
  const bodyGroupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const owlRef = useRef<THREE.Group>(null);

  const robeTex = useMemo(() => getClothTexture(robeColor), [robeColor]);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: `npc_${id}`,
      label: interactLabel,
      position: new THREE.Vector3(...position),
      radius: 3.4,
      enabled: true,
      onInteract,
    });
  }, [id, position, interactLabel, onInteract]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyGroupRef.current) {
      bodyGroupRef.current.position.y = Math.sin(t * 1.5) * 0.018;
    }
    if (headRef.current) {
      headRef.current.rotation.y = isSpeaking ? Math.sin(t * 3.2) * 0.09 : Math.sin(t * 0.9) * 0.04;
      headRef.current.rotation.x = isSpeaking ? Math.sin(t * 5.0) * 0.04 : 0;
    }
    if (mouthRef.current) {
      mouthRef.current.scale.y = isSpeaking ? 0.8 + Math.abs(Math.sin(t * 14)) * 1.8 : 0.4;
    }
    if (owlRef.current) {
      owlRef.current.position.y = 2.08 + Math.sin(t * 2.4) * 0.11;
      owlRef.current.rotation.y = Math.sin(t * 0.8) * 0.3;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CapsuleCollider args={[0.5, 0.34]} position={[0, 0.85, 0]} />
      </RigidBody>

      <group ref={bodyGroupRef}>
        {/* Long Tailored Robe Lower Skirt */}
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.17, 0.28, 1.04, 16]} />
          <meshStandardMaterial map={robeTex.map} bumpMap={robeTex.bumpMap} bumpScale={0.018} roughness={0.86} />
        </mesh>
        {/* Upper Tailored Robe Torso */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.185, 0.16, 0.48, 16]} />
          <meshStandardMaterial map={robeTex.map} bumpMap={robeTex.bumpMap} bumpScale={0.018} roughness={0.86} />
        </mesh>
        {/* Embroidered Collar / Mantle */}
        <mesh position={[0, 1.39, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.22, 0.08, 16]} />
          <meshStandardMaterial color={accentColor} roughness={0.55} metalness={0.25} />
        </mesh>
        {/* Neck */}
        <mesh position={[0, 1.46, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.11, 10]} />
          <meshStandardMaterial color={skinTone} roughness={0.62} />
        </mesh>

        {/* Sculpted Human Head with Lip-Sync */}
        <group ref={headRef} position={[0, 1.61, 0]}>
          <mesh castShadow scale={[0.92, 1.08, 0.98]}>
            <sphereGeometry args={[0.135, 20, 20]} />
            <meshStandardMaterial color={skinTone} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.055, 0.02]} scale={[0.78, 0.7, 0.85]}>
            <sphereGeometry args={[0.105, 14, 12]} />
            <meshStandardMaterial color={skinTone} roughness={0.62} />
          </mesh>
          {/* Eyes */}
          {[-0.044, 0.044].map((ex, i) => (
            <group key={i} position={[ex, 0.015, 0.115]}>
              <mesh scale={[1.2, 0.75, 0.5]}>
                <sphereGeometry args={[0.015, 8, 8]} />
                <meshStandardMaterial color="#ece7dc" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0.006]}>
                <sphereGeometry args={[0.008, 8, 8]} />
                <meshStandardMaterial color="#1f2833" roughness={0.2} />
              </mesh>
            </group>
          ))}
          {/* Animated Mouth (Lip-Sync) */}
          <mesh ref={mouthRef} position={[0, -0.052, 0.114]}>
            <boxGeometry args={[0.032, 0.01, 0.01]} />
            <meshStandardMaterial color="#5e322e" roughness={0.7} />
          </mesh>
          {/* Hair */}
          <mesh position={[0, 0.04, -0.015]} castShadow scale={[0.96, 1.05, 1.02]}>
            <sphereGeometry args={[0.142, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.64]} />
            <meshStandardMaterial color={hairColor} roughness={0.82} />
          </mesh>
        </group>

        {/* Arms */}
        <mesh position={[0.21, 1.15, 0.03]} rotation={[0.22, 0, -0.1]} castShadow>
          <capsuleGeometry args={[0.045, 0.34, 6, 10]} />
          <meshStandardMaterial map={robeTex.map} bumpMap={robeTex.bumpMap} bumpScale={0.015} roughness={0.86} />
        </mesh>
        <mesh position={[-0.21, 1.15, 0.03]} rotation={[0.22, 0, 0.1]} castShadow>
          <capsuleGeometry args={[0.045, 0.34, 6, 10]} />
          <meshStandardMaterial map={robeTex.map} bumpMap={robeTex.bumpMap} bumpScale={0.015} roughness={0.86} />
        </mesh>
      </group>

      {hasOwlConstruct && (
        <group ref={owlRef} position={[0.64, 2.08, 0.25]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.1, 0.14, 6, 10]} />
            <meshStandardMaterial color="#b9934c" metalness={0.72} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.14, 0.06]}>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshStandardMaterial color="#d4af62" metalness={0.68} roughness={0.3} />
          </mesh>
          <mesh position={[-0.15, 0.04, 0]} rotation={[0, 0, 0.35]}>
            <boxGeometry args={[0.2, 0.035, 0.12]} />
            <meshStandardMaterial color="#8c6b2f" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0.15, 0.04, 0]} rotation={[0, 0, -0.35]}>
            <boxGeometry args={[0.2, 0.035, 0.12]} />
            <meshStandardMaterial color="#8c6b2f" metalness={0.7} roughness={0.35} />
          </mesh>
          <pointLight color="#ffb85c" intensity={1.8} distance={5} decay={2} />
        </group>
      )}

      <Html position={[0, 2.15, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded border border-[#b9934c]/55 bg-[#120f0d]/85 px-2.5 py-0.5 text-center shadow-lg backdrop-blur-sm">
          <div className="font-display text-[11px] font-semibold tracking-wider text-[#e8d5a8]">{name}</div>
          <div className="text-[9px] italic text-[#b6a68c]">{title}</div>
        </div>
      </Html>
    </group>
  );
};
