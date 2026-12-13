import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SpellProjectileRequest, worldRegistry } from '../../core/engine/WorldRegistry';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';
import { eventBus } from '../../core/event-system/EventBus';

interface ActiveProjectile extends SpellProjectileRequest {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  age: number;
}

interface ImpactBurst {
  id: string;
  position: THREE.Vector3;
  color: string;
  age: number;
}

export const SpellProjectiles: React.FC = () => {
  const currentZone = useGameStore((s) => s.currentZone);
  const projectilesRef = useRef<ActiveProjectile[]>([]);
  const burstsRef = useRef<ImpactBurst[]>([]);
  const [, forceRender] = useState(0);

  useEffect(() => {
    projectilesRef.current = [];
    burstsRef.current = [];
    forceRender((n) => n + 1);
  }, [currentZone]);

  useEffect(() => {
    return worldRegistry.onProjectileSpawn((req) => {
      projectilesRef.current.push({
        ...req,
        position: new THREE.Vector3(...req.origin),
        velocity: new THREE.Vector3(...req.direction).multiplyScalar(22),
        age: 0,
      });
      forceRender((n) => n + 1);
    });
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    let dirty = false;

    const targets = worldRegistry.getSpellTargets();
    const alive: ActiveProjectile[] = [];

    for (const p of projectilesRef.current) {
      p.age += dt;
      p.position.addScaledVector(p.velocity, dt);

      let hitTarget = false;
      for (const target of targets) {
        if (p.position.distanceTo(target.position) <= target.radius) {
          if (target.acceptedSpells.includes(p.spellId)) {
            target.onHit(p.spellId);
            audioEngine.playChime(1.1);
            eventBus.emit('spell:hit', {
              spellId: p.spellId,
              targetId: target.id,
              position: [p.position.x, p.position.y, p.position.z],
            });
          }
          burstsRef.current.push({
            id: `burst_${p.id}`,
            position: p.position.clone(),
            color: p.color,
            age: 0,
          });
          hitTarget = true;
          dirty = true;
          break;
        }
      }

      if (!hitTarget && p.age < 1.8 && p.position.y > 0.1) {
        alive.push(p);
      } else if (!hitTarget) {
        dirty = true;
      }
    }

    if (alive.length !== projectilesRef.current.length) {
      projectilesRef.current = alive;
      dirty = true;
    }

    const aliveBursts: ImpactBurst[] = [];
    for (const b of burstsRef.current) {
      b.age += dt;
      if (b.age < 0.55) {
        aliveBursts.push(b);
      } else {
        dirty = true;
      }
    }
    burstsRef.current = aliveBursts;

    if (dirty) forceRender((n) => n + 1);
  });

  return (
    <group>
      {projectilesRef.current.map((p) => (
        <ProjectileOrb key={p.id} projectile={p} />
      ))}
      {burstsRef.current.map((b) => (
        <BurstEffect key={b.id} burst={b} />
      ))}
    </group>
  );
};

const ProjectileOrb: React.FC<{ projectile: ActiveProjectile }> = ({ projectile }) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(projectile.position);
      groupRef.current.rotation.y += 0.25;
      groupRef.current.rotation.x += 0.18;
    }
  });

  return (
    <group ref={groupRef} position={projectile.origin}>
      <mesh>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial
          color={projectile.color}
          emissive={projectile.color}
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial
          color={projectile.secondaryColor}
          emissive={projectile.secondaryColor}
          emissiveIntensity={1.6}
          transparent
          opacity={0.45}
          wireframe
        />
      </mesh>
      <pointLight color={projectile.color} intensity={5} distance={7} decay={2} />
    </group>
  );
};

const BurstEffect: React.FC<{ burst: ImpactBurst }> = ({ burst }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!meshRef.current) return;
    const progress = burst.age / 0.55;
    const scale = 0.5 + progress * 2.4;
    meshRef.current.scale.setScalar(scale);
    const mat = meshRef.current.material as THREE.MeshStandardMaterial;
    mat.opacity = Math.max(0, 1 - progress);
  });

  return (
    <mesh ref={meshRef} position={burst.position}>
      <sphereGeometry args={[0.5, 14, 14]} />
      <meshStandardMaterial
        color={burst.color}
        emissive={burst.color}
        emissiveIntensity={2.5}
        transparent
        opacity={0.9}
        toneMapped={false}
      />
    </mesh>
  );
};
