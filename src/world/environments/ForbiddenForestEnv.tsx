import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';
import { eventBus } from '../../core/event-system/EventBus';
import { CollectibleItem } from '../interactions/InteractiveProp';
import { getForestGroundTexture, getStoneTexture, getWoodTexture } from '../materials/ProceduralTextures';
import { VolumetricBeam } from '../materials/CinematicAtmosphere';

const FOREST_TREES: [number, number, number][] = [
  [-12, 16, 1.35],
  [12, 16, 1.25],
  [-15, 8, 1.45],
  [14, 9, 1.2],
  [-18, -2, 1.4],
  [17, -3, 1.3],
  [-14, -12, 1.35],
  [15, -13, 1.25],
  [-9, -20, 1.15],
  [10, -21, 1.35],
  [-21, 14, 1.25],
  [21, 12, 1.45],
  [-20, -18, 1.4],
  [20, -19, 1.3],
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

  const groundTex = useMemo(() => getForestGroundTexture(12, 12), []);
  const barkTex = useMemo(() => getWoodTexture(1, 4, '#241811'), []);
  const stoneTex = useMemo(() => getStoneTexture(3, 3, '#30343a'), []);

  const hazardCooldownRef = useRef(0);
  const stagRef = useRef<THREE.Group>(null);
  const mistRef = useRef<THREE.Mesh>(null);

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

  useEffect(() => {
    const u1 = worldRegistry.registerInteractable({
      id: 'forest_clue_west',
      label: clue1 ? 'West Rune Recorded' : 'Inspect Mossy Rune Monolith',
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
      label: clue2 ? 'East Rune Recorded' : 'Inspect Ancient Hollow Stone',
      position: new THREE.Vector3(10.5, 1.0, -12),
      radius: 3.0,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.forest_clue_2) {
          audioEngine.playChime(1.2);
          s.setStoryFlag('forest_clue_2', true);
          s.incrementQuestObjective('q_ch6_forest', 'obj_forest_clues', 1);
          s.pushToast('Forest Clue II', '"Only a pure-hearted mage may pass the Chess & Winged Key."', 'quest');
        }
      },
    });
    return () => {
      u1();
      u2();
    };
  }, [clue1, clue2]);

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
          s.pushToast('Stag-Guardian Healed!', 'The Guardian opens the Hidden Cavern to the Sunken Chambers ahead!', 'quest');
          s.saveGame(false);
        } else {
          s.pushToast('Stag-Guardian', 'Its silver-moss antlers glow softly, wishing you courage.', 'info');
        }
      },
    });
  }, [stagRescued]);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'forest_cave_portal',
      label: stagRescued ? 'Descend into the Sunken Chambers → Chapter VII' : 'Sealed Cavern Mouth (Rescue the Stag-Guardian)',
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
      stagRef.current.position.y = Math.sin(t * 1.8) * 0.04;
    }
    if (mistRef.current && !mistCleared) {
      mistRef.current.position.y = 2.0 + Math.sin(t * 1.4) * 0.14;
    }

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

  const sparkleCount = quality === 'low' ? 20 : quality === 'medium' ? 50 : 95;

  return (
    <group>
      {/* Cold Moonlit Thick Woodland Fog */}
      <color attach="background" args={['#050a0d']} />
      <fogExp2 attach="fog" args={['#081014', 0.045]} />
      <ambientLight intensity={0.25} color="#7fa39c" />
      <directionalLight position={[-12, 26, 10]} intensity={1.0} color="#a9c6d9" castShadow={quality !== 'low'} />

      {/* Slanted Moonlight Canopy Beams */}
      <VolumetricBeam position={[-3, 7, 10]} rotation={[0.2, 0, -0.22]} color="#9ab8d4" height={15} radius={3.2} opacity={0.05} />
      <VolumetricBeam position={[3, 7, -14]} rotation={[0.15, 0, 0.25]} color="#9ab8d4" height={15} radius={3.2} opacity={0.055} />

      {/* Natural Forest Earth Floor */}
      <RigidBody type="fixed" colliders={false} friction={0.88}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[62, 62]} />
          <meshStandardMaterial map={groundTex.map} bumpMap={groundTex.bumpMap} bumpScale={0.05} roughness={0.96} />
        </mesh>
        <CuboidCollider args={[31, 0.5, 31]} position={[0, -0.5, 0]} />
      </RigidBody>

      <RigidBody type="fixed">
        <mesh position={[-25, 2.5, 0]} visible={false}><boxGeometry args={[1, 6, 60]} /></mesh>
        <mesh position={[25, 2.5, 0]} visible={false}><boxGeometry args={[1, 6, 60]} /></mesh>
        <mesh position={[0, 2.5, 26]} visible={false}><boxGeometry args={[52, 6, 1]} /></mesh>
        <mesh position={[0, 2.5, -27]} visible={false}><boxGeometry args={[52, 6, 1]} /></mesh>
      </RigidBody>

      {/* Towering Gnarled Forest Pines & Roots */}
      {FOREST_TREES.map(([x, z, sc], idx) => (
        <group key={idx} position={[x, 0, z]} scale={sc}>
          <RigidBody type="fixed">
            <mesh position={[0, 2.5, 0]} castShadow>
              <cylinderGeometry args={[0.32, 0.62, 5.0, 9]} />
              <meshStandardMaterial map={barkTex.map} bumpMap={barkTex.bumpMap} bumpScale={0.05} roughness={0.95} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 5.2, 0]} castShadow>
            <coneGeometry args={[2.3, 4.4, 8]} />
            <meshStandardMaterial color="#102119" roughness={0.94} />
          </mesh>
          <mesh position={[0, 7.3, 0]} castShadow>
            <coneGeometry args={[1.65, 3.8, 8]} />
            <meshStandardMaterial color="#13261d" roughness={0.94} />
          </mesh>
        </group>
      ))}

      {/* Subtle Nocturnal Glowing Forest Flora */}
      {[
        [-4, 12],
        [4.5, 7],
        [-7, -1],
        [7, -6],
        [-5, -16],
      ].map(([x, z], idx) => (
        <group key={idx} position={[x, 0, z]}>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.06, 0.1, 0.44, 8]} />
            <meshStandardMaterial color="#9ea8a4" />
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <sphereGeometry args={[0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#6ca39e" emissive="#3d7873" emissiveIntensity={1.4} />
          </mesh>
          <pointLight position={[0, 0.75, 0]} color="#7ab5ae" intensity={1.8} distance={6.5} decay={2} />
        </group>
      ))}

      {/* Shadow Mist Barrier */}
      {!mistCleared && (
        <group position={[0, 0, 2]}>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[12, 2.5, 0.6]} position={[0, 2.2, 0]} />
          </RigidBody>
          <mesh ref={mistRef} position={[0, 2.0, 0]}>
            <boxGeometry args={[22, 4.2, 0.9]} />
            <meshStandardMaterial color="#271e38" emissive="#422c63" emissiveIntensity={0.85} transparent opacity={0.68} />
          </mesh>
        </group>
      )}

      {/* Shadow Briar Hazard Patches */}
      {THORN_ZONES.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <circleGeometry args={[2.0, 18]} />
            <meshStandardMaterial color="#2b0b12" emissive="#6e1627" emissiveIntensity={0.75} />
          </mesh>
          <pointLight position={[0, 0.6, 0]} color="#a32b41" intensity={2.0} distance={6} />
        </group>
      ))}

      {/* Carved Rune Clue Monoliths */}
      <mesh position={[-10, 0.75, -4]} castShadow>
        <boxGeometry args={[0.9, 1.5, 0.9]} />
        <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} emissive={clue1 ? '#4d8c5a' : '#5e88b5'} emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[10.5, 0.75, -12]} castShadow>
        <dodecahedronGeometry args={[0.65, 0]} />
        <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} emissive={clue2 ? '#4d8c5a' : '#b58438'} emissiveIntensity={0.65} />
      </mesh>

      {/* Mossback Stag-Guardian */}
      <group ref={stagRef} position={[0, 0, -15.5]}>
        <RigidBody type="fixed">
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[0.65, 0.65, 1.45]} />
            <meshStandardMaterial color="#4f3b2c" roughness={0.88} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 1.7, 0.65]} rotation={[-0.35, 0, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.22, 0.85, 8]} />
          <meshStandardMaterial color="#4f3b2c" roughness={0.88} />
        </mesh>
        <mesh position={[0, 2.1, 0.85]} castShadow>
          <boxGeometry args={[0.28, 0.26, 0.42]} />
          <meshStandardMaterial color="#423023" roughness={0.88} />
        </mesh>
        <mesh position={[-0.24, 2.5, 0.8]} rotation={[0, 0, 0.45]}>
          <cylinderGeometry args={[0.035, 0.045, 0.65, 6]} />
          <meshStandardMaterial color={stagRescued ? '#7fb88c' : '#859c62'} emissive={stagRescued ? '#4d8c5a' : '#4b5e2e'} emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0.24, 2.5, 0.8]} rotation={[0, 0, -0.45]}>
          <cylinderGeometry args={[0.035, 0.045, 0.65, 6]} />
          <meshStandardMaterial color={stagRescued ? '#7fb88c' : '#859c62'} emissive={stagRescued ? '#4d8c5a' : '#4b5e2e'} emissiveIntensity={1.2} />
        </mesh>
        <pointLight position={[0, 2.2, 0.8]} color={stagRescued ? '#7fb88c' : '#c9a155'} intensity={3.5} distance={10} />
      </group>

      {/* Rocky Cavern Mouth */}
      <group position={[0, 0, -24]}>
        <mesh position={[0, 2.2, 0]}>
          <torusGeometry args={[2.2, 0.42, 10, 24]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} emissive={stagRescued ? '#5e88b5' : '#000000'} emissiveIntensity={stagRescued ? 0.8 : 0} />
        </mesh>
        {stagRescued && (
          <mesh position={[0, 2.2, 0]}>
            <circleGeometry args={[1.9, 24]} />
            <meshBasicMaterial color="#6e98c2" transparent opacity={0.3} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      <CollectibleItem worldObjId="forest_herb_1" itemId="moonpetal_herb" label="Moonpetal Sprig" position={[-6, 0.7, 9]} color="#7fb88c" kind="herb" />
      <CollectibleItem worldObjId="forest_ember_1" itemId="ember_root" label="Ember-Root Bark" position={[7, 0.8, 11]} color="#d4884c" kind="herb" />
      <CollectibleItem worldObjId="forest_shard_1" itemId="starlight_shard" label="Starlight Shard" position={[-11, 1.0, -14]} color="#e5c17b" />
      <CollectibleItem worldObjId="forest_shard_2" itemId="starlight_shard" label="Starlight Shard" position={[11, 1.0, -4]} color="#e5c17b" />

      <Sparkles count={sparkleCount} scale={[46, 7, 48]} position={[0, 3, 0]} size={1.5} speed={0.22} color="#9bc4b5" />
    </group>
  );
};
