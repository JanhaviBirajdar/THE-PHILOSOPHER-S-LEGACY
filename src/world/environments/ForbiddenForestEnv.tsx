import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';
import { eventBus } from '../../core/event-system/EventBus';
import { CollectibleItem } from '../interactions/InteractiveProp';

const FOREST_TREES: [number, number, number][] = [
  [-12, 16, 1.3],
  [12, 16, 1.2],
  [-15, 8, 1.4],
  [14, 9, 1.15],
  [-18, -2, 1.35],
  [17, -3, 1.25],
  [-14, -12, 1.3],
  [15, -13, 1.2],
  [-9, -20, 1.1],
  [10, -21, 1.3],
  [-21, 14, 1.2],
  [21, 12, 1.4],
  [-20, -18, 1.35],
  [20, -19, 1.25],
];

const THORN_ZONES: [number, number, number][] = [
  [-5, 0, -6],
  [5, 0, -9],
];

export const ForbiddenForestEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const mistCleared = useGameStore((s) => Boolean(s.storyFlags.forest_mist_cleared));
  const stagRescued = useGameStore((s) => Boolean(s.storyFlags.forest_stag_rescued));
  const clue1 = useGameStore((s) => Boolean(s.storyFlags.forest_clue_1));
  const clue2 = useGameStore((s) => Boolean(s.storyFlags.forest_clue_2));

  const hazardCooldownRef = useRef(0);
  const stagRef = useRef<THREE.Group>(null);
  const mistRef = useRef<THREE.Mesh>(null);

  // Register Mist Barrier (Ventus disperses it)
  useEffect(() => {
    const clearMist = () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.forest_mist_cleared) {
        audioEngine.playDoorUnlock();
        s.setStoryFlag('forest_mist_cleared', true);
        s.completeQuestObjective('q_ch6_forest', 'obj_clear_mist');
        s.pushToast('Shadow Mist Dispersed!', 'The northern forest trail is now open.', 'quest');
        s.saveGame(false);
      }
    };

    const unsubTarget = worldRegistry.registerSpellTarget({
      id: 'forest_mist_wall',
      position: new THREE.Vector3(0, 2.0, 2),
      radius: 3.2,
      acceptedSpells: ['ventus'],
      onHit: clearMist,
    });

    const unsubCast = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if (spellId !== 'ventus') return;
      if (Math.hypot(origin[0], origin[2] - 2) <= 7.5) clearMist();
    });

    return () => {
      unsubTarget();
      unsubCast();
    };
  }, []);

  // Register 2 Forest Clues
  useEffect(() => {
    const u1 = worldRegistry.registerInteractable({
      id: 'forest_clue_west',
      label: clue1 ? 'West Rune Recorded' : 'Inspect Mossy Rune Stone',
      position: new THREE.Vector3(-10, 1.0, -4),
      radius: 3.0,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.forest_clue_1) {
          audioEngine.playChime(1.1);
          s.setStoryFlag('forest_clue_1', true);
          s.incrementQuestObjective('q_ch6_forest', 'obj_forest_clues', 1);
          s.pushToast('Forest Clue I', '"Malakor seeks the Sunken Vault beneath the roots..."', 'quest');
        }
      },
    });
    const u2 = worldRegistry.registerInteractable({
      id: 'forest_clue_east',
      label: clue2 ? 'East Rune Recorded' : 'Inspect Glowing Hollow',
      position: new THREE.Vector3(10.5, 1.0, -12),
      radius: 3.0,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.forest_clue_2) {
          audioEngine.playChime(1.2);
          s.setStoryFlag('forest_clue_2', true);
          s.incrementQuestObjective('q_ch6_forest', 'obj_forest_clues', 1);
          s.pushToast('Forest Clue II', '"Only a pure-hearted wizard can pass the Chess & Winged Key."', 'quest');
        }
      },
    });
    return () => {
      u1();
      u2();
    };
  }, [clue1, clue2]);

  // Register Mossback Stag-Guardian Rescue
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'forest_stag_guardian',
      label: stagRescued ? 'Speak with Mossback Stag-Guardian' : 'Heal & Rescue Mossback Stag-Guardian',
      position: new THREE.Vector3(0, 1.2, -15.5),
      radius: 3.5,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        s.discoverCreature('sylvan_stag');
        if (!s.storyFlags.forest_stag_rescued) {
          audioEngine.playChime(1.4);
          s.setStoryFlag('forest_stag_rescued', true);
          s.befriendCreature('sylvan_stag');
          s.completeQuestObjective('q_ch6_forest', 'obj_rescue_stag');
          s.pushToast('Stag-Guardian Healed!', 'The Guardian opens the Hidden Cave to the Sunken Chambers ahead!', 'quest');
          s.saveGame(false);
        } else {
          s.pushToast('Stag-Guardian', 'Its mossy antlers glow warmly, wishing you courage.', 'info');
        }
      },
    });
  }, [stagRescued]);

  // Register Hidden Cave Entrance -> Chapter 7 (Sunken Chambers)
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'forest_cave_portal',
      label: stagRescued ? 'Descend into the Sunken Chambers → Chapter VII' : 'Sealed Cavern Entrance (Rescue the Stag-Guardian)',
      position: new THREE.Vector3(0, 1.5, -24),
      radius: 3.8,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.forest_stag_rescued) {
          s.pushToast('Cavern Sealed', 'Clear the mist with Ventus (5 + F) and rescue the Stag-Guardian first!', 'info');
          return;
        }
        audioEngine.playDoorUnlock();
        s.transitionToZone('underground_chambers', [0, 1.2, 26]);
      },
    });
  }, [stagRescued]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (stagRef.current) {
      stagRef.current.position.y = Math.sin(t * 2) * 0.05;
    }
    if (mistRef.current && !mistCleared) {
      mistRef.current.position.y = 2.0 + Math.sin(t * 1.5) * 0.15;
    }

    // Shadow Briar hazard proximity check
    if (hazardCooldownRef.current > 0) {
      hazardCooldownRef.current -= dt;
    } else {
      const p = worldRegistry.playerPos;
      for (const [tx, , tz] of THORN_ZONES) {
        if (Math.hypot(p.x - tx, p.z - tz) < 2.2) {
          hazardCooldownRef.current = 2.2;
          useGameStore.getState().damagePlayer(15);
          break;
        }
      }
    }
  });

  const sparkleCount = quality === 'low' ? 30 : quality === 'medium' ? 75 : 130;

  return (
    <group>
      <color attach="background" args={['#061114']} />
      <fog attach="fog" args={['#07171c', 16, 54]} />
      <ambientLight intensity={0.4} color="#6ee7b7" />
      <directionalLight position={[-12, 24, 10]} intensity={1.0} color="#a7f3d0" castShadow={quality !== 'low'} />

      {/* Mossy Forest Ground */}
      <RigidBody type="fixed" colliders={false} friction={0.85}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[62, 62]} />
          <meshStandardMaterial color="#10251c" roughness={0.95} />
        </mesh>
        <CuboidCollider args={[31, 0.5, 31]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Perimeter Forest Boundary */}
      <RigidBody type="fixed">
        <mesh position={[-25, 2.5, 0]} visible={false}>
          <boxGeometry args={[1, 6, 60]} />
        </mesh>
        <mesh position={[25, 2.5, 0]} visible={false}>
          <boxGeometry args={[1, 6, 60]} />
        </mesh>
        <mesh position={[0, 2.5, 26]} visible={false}>
          <boxGeometry args={[52, 6, 1]} />
        </mesh>
        <mesh position={[0, 2.5, -27]} visible={false}>
          <boxGeometry args={[52, 6, 1]} />
        </mesh>
      </RigidBody>

      {/* Ancient Pine Trees */}
      {FOREST_TREES.map(([x, z, sc], idx) => (
        <group key={idx} position={[x, 0, z]} scale={sc}>
          <RigidBody type="fixed">
            <mesh position={[0, 2.2, 0]} castShadow>
              <cylinderGeometry args={[0.35, 0.55, 4.4, 8]} />
              <meshStandardMaterial color="#2a1d15" roughness={0.95} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 5.4, 0]} castShadow>
            <coneGeometry args={[2.3, 5.5, 7]} />
            <meshStandardMaterial color="#0f3325" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Bioluminescent Glowing Mushrooms */}
      {[
        [-4, 12],
        [4.5, 7],
        [-7, -1],
        [7, -6],
        [-5, -16],
      ].map(([x, z], idx) => (
        <group key={idx} position={[x, 0, z]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 0.5, 8]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          <mesh position={[0, 0.52, 0]}>
            <sphereGeometry args={[0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.8} />
          </mesh>
          <pointLight position={[0, 0.8, 0]} color="#22d3ee" intensity={2.2} distance={7} decay={2} />
        </group>
      ))}

      {/* Shadow Mist Barrier (Ventus clears it) */}
      {!mistCleared && (
        <group position={[0, 0, 2]}>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[12, 2.5, 0.6]} position={[0, 2.2, 0]} />
          </RigidBody>
          <mesh ref={mistRef} position={[0, 2.0, 0]}>
            <boxGeometry args={[22, 4.2, 0.9]} />
            <meshStandardMaterial
              color="#4c1d95"
              emissive="#6d28d9"
              emissiveIntensity={1.1}
              transparent
              opacity={0.62}
            />
          </mesh>
        </group>
      )}

      {/* Shadow Briar Hazard Patches */}
      {THORN_ZONES.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <circleGeometry args={[2.1, 18]} />
            <meshStandardMaterial color="#4c0519" emissive="#be123c" emissiveIntensity={0.9} />
          </mesh>
          <pointLight position={[0, 0.6, 0]} color="#f43f5e" intensity={2.5} distance={6} />
        </group>
      ))}

      {/* Forest Clues */}
      <mesh position={[-10, 0.7, -4]} castShadow>
        <boxGeometry args={[0.9, 1.4, 0.9]} />
        <meshStandardMaterial color="#334155" emissive={clue1 ? '#34d399' : '#38bdf8'} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[10.5, 0.7, -12]} castShadow>
        <dodecahedronGeometry args={[0.65, 0]} />
        <meshStandardMaterial color="#334155" emissive={clue2 ? '#34d399' : '#fbbf24'} emissiveIntensity={0.9} />
      </mesh>

      {/* Mossback Stag-Guardian (Original 3D Creature) */}
      <group ref={stagRef} position={[0, 0, -15.5]}>
        <RigidBody type="fixed">
          <mesh position={[0, 1.1, 0]} castShadow>
            <boxGeometry args={[0.7, 0.7, 1.5]} />
            <meshStandardMaterial color="#6b4f3a" roughness={0.85} />
          </mesh>
        </RigidBody>
        {/* Neck & Head */}
        <mesh position={[0, 1.75, 0.65]} rotation={[-0.35, 0, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.24, 0.85, 8]} />
          <meshStandardMaterial color="#6b4f3a" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.15, 0.85]} castShadow>
          <boxGeometry args={[0.32, 0.3, 0.45]} />
          <meshStandardMaterial color="#5c422f" roughness={0.85} />
        </mesh>
        {/* Glowing Mossy Antlers */}
        <mesh position={[-0.25, 2.55, 0.8]} rotation={[0, 0, 0.45]}>
          <cylinderGeometry args={[0.04, 0.05, 0.65, 6]} />
          <meshStandardMaterial
            color={stagRescued ? '#34d399' : '#a3e635'}
            emissive={stagRescued ? '#10b981' : '#65a30d'}
            emissiveIntensity={1.6}
          />
        </mesh>
        <mesh position={[0.25, 2.55, 0.8]} rotation={[0, 0, -0.45]}>
          <cylinderGeometry args={[0.04, 0.05, 0.65, 6]} />
          <meshStandardMaterial
            color={stagRescued ? '#34d399' : '#a3e635'}
            emissive={stagRescued ? '#10b981' : '#65a30d'}
            emissiveIntensity={1.6}
          />
        </mesh>
        <pointLight position={[0, 2.2, 0.8]} color={stagRescued ? '#34d399' : '#fbbf24'} intensity={4} distance={10} />
      </group>

      {/* Hidden Cave Entrance */}
      <group position={[0, 0, -24]}>
        <mesh position={[0, 2.2, 0]}>
          <torusGeometry args={[2.1, 0.28, 10, 24]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive={stagRescued ? '#38bdf8' : '#0f172a'}
            emissiveIntensity={stagRescued ? 1.4 : 0.2}
          />
        </mesh>
        {stagRescued && (
          <mesh position={[0, 2.2, 0]}>
            <circleGeometry args={[1.95, 24]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.38} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* Forest Ingredients & Shards */}
      <CollectibleItem worldObjId="forest_herb_1" itemId="moonpetal_herb" label="Moonpetal Sprig" position={[-6, 0.7, 9]} color="#34d399" kind="herb" />
      <CollectibleItem worldObjId="forest_ember_1" itemId="ember_root" label="Ember-Root Bark" position={[7, 0.8, 11]} color="#f97316" kind="herb" />
      <CollectibleItem worldObjId="forest_shard_1" itemId="starlight_shard" label="Starlight Shard" position={[-11, 1.0, -14]} />
      <CollectibleItem worldObjId="forest_shard_2" itemId="starlight_shard" label="Starlight Shard" position={[11, 1.0, -4]} />

      <Sparkles count={sparkleCount} scale={[46, 7, 48]} position={[0, 3, 0]} size={2.2} speed={0.35} color="#6ee7b7" />
    </group>
  );
};
