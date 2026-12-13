import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';

interface CollectibleItemProps {
  worldObjId: string;
  itemId: string;
  label: string;
  position: [number, number, number];
  color?: string;
  kind?: 'shard' | 'book' | 'herb' | 'astrolabe';
}

export const CollectibleItem: React.FC<CollectibleItemProps> = ({
  worldObjId,
  itemId,
  label,
  position,
  color = '#fde047',
  kind = 'shard',
}) => {
  const collected = useGameStore((s) => s.collectedIds.includes(worldObjId));
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (collected) return;
    return worldRegistry.registerInteractable({
      id: `collect_${worldObjId}`,
      label: `Collect ${label}`,
      position: new THREE.Vector3(...position),
      radius: 2.6,
      enabled: !collected,
      onInteract: () => {
        audioEngine.playChime(1.2);
        useGameStore.getState().collectWorldObject(worldObjId, itemId, 1);
      },
    });
  }, [worldObjId, itemId, label, position, collected]);

  useFrame((state) => {
    if (!groupRef.current || collected) return;
    const t = state.clock.elapsedTime;
    groupRef.current.position.y = position[1] + Math.sin(t * 2.4 + position[0]) * 0.14;
    groupRef.current.rotation.y = t * 1.4;
  });

  if (collected) return null;

  return (
    <group ref={groupRef} position={position}>
      {kind === 'book' ? (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.08, 0.56]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.045, 0]}>
            <boxGeometry args={[0.32, 0.02, 0.44]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={1.1} />
          </mesh>
        </group>
      ) : kind === 'herb' ? (
        <group>
          <mesh castShadow>
            <dodecahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={0.8} />
          </mesh>
        </group>
      ) : kind === 'astrolabe' ? (
        <group>
          <mesh>
            <torusGeometry args={[0.24, 0.03, 8, 24]} />
            <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.17, 0.025, 8, 20]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      ) : (
        <mesh castShadow>
          <octahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={2.1}
            toneMapped={false}
          />
        </mesh>
      )}
      <pointLight color={color} intensity={2.2} distance={5} decay={2} />
    </group>
  );
};
