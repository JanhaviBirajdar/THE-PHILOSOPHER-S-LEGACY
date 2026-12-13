import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { CapsuleCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { worldRegistry } from '../../core/engine/WorldRegistry';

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
  skinTone = '#e6bea0',
  hasOwlConstruct = false,
  interactLabel,
  onInteract,
}) => {
  const bodyGroupRef = useRef<THREE.Group>(null);
  const owlRef = useRef<THREE.Group>(null);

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
      bodyGroupRef.current.position.y = Math.sin(t * 1.8) * 0.025;
    }
    if (owlRef.current) {
      owlRef.current.position.y = 2.05 + Math.sin(t * 2.8) * 0.14;
      owlRef.current.rotation.y = Math.sin(t * 0.9) * 0.35;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CapsuleCollider args={[0.5, 0.35]} position={[0, 0.85, 0]} />
      </RigidBody>

      <group ref={bodyGroupRef}>
        {/* Robe Skirt */}
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.34, 1.04, 14]} />
          <meshStandardMaterial color={robeColor} roughness={0.75} />
        </mesh>
        {/* Upper Torso */}
        <mesh position={[0, 1.15, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.28, 8, 14]} />
          <meshStandardMaterial color={robeColor} roughness={0.72} />
        </mesh>
        {/* Collar Mantle */}
        <mesh position={[0, 1.36, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.28, 0.1, 14]} />
          <meshStandardMaterial color={accentColor} roughness={0.5} />
        </mesh>
        {/* Head */}
        <mesh position={[0, 1.62, 0]} castShadow>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color={skinTone} roughness={0.65} />
        </mesh>
        {/* Hair */}
        <mesh position={[0, 1.68, -0.02]} castShadow>
          <sphereGeometry args={[0.19, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
          <meshStandardMaterial color={hairColor} roughness={0.78} />
        </mesh>
        {/* Arms */}
        <mesh position={[0.25, 1.1, 0.05]} rotation={[0.3, 0, -0.15]} castShadow>
          <capsuleGeometry args={[0.055, 0.32, 6, 10]} />
          <meshStandardMaterial color={robeColor} roughness={0.75} />
        </mesh>
        <mesh position={[-0.25, 1.1, 0.05]} rotation={[0.3, 0, 0.15]} castShadow>
          <capsuleGeometry args={[0.055, 0.32, 6, 10]} />
          <meshStandardMaterial color={robeColor} roughness={0.75} />
        </mesh>
      </group>

      {hasOwlConstruct && (
        <group ref={owlRef} position={[0.68, 2.05, 0.25]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.12, 0.14, 6, 10]} />
            <meshStandardMaterial color="#d4af37" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.14, 0.08]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#f5d061" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[-0.16, 0.04, 0]} rotation={[0, 0, 0.4]}>
            <boxGeometry args={[0.22, 0.04, 0.14]} />
            <meshStandardMaterial color="#b48a28" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0.16, 0.04, 0]} rotation={[0, 0, -0.4]}>
            <boxGeometry args={[0.22, 0.04, 0.14]} />
            <meshStandardMaterial color="#b48a28" metalness={0.7} roughness={0.3} />
          </mesh>
          <pointLight color="#fbbf24" intensity={2} distance={5} decay={2} />
        </group>
      )}

      <Html position={[0, 2.2, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-full border border-amber-300/40 bg-slate-950/75 px-2.5 py-0.5 text-center backdrop-blur-sm">
          <div className="text-[11px] font-semibold tracking-wide text-amber-200">{name}</div>
          <div className="text-[9px] text-slate-300">{title}</div>
        </div>
      </Html>
    </group>
  );
};
