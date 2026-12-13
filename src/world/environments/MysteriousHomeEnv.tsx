import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';
import { CollectibleItem } from '../interactions/InteractiveProp';
import { NpcCharacter } from '../../characters/npcs/NpcCharacter';

const TREE_POSITIONS: [number, number, number, number][] = [
  [-12, 0, -10, 1.2],
  [-14, 0, 4, 1.0],
  [-11, 0, 14, 1.15],
  [13, 0, -9, 1.1],
  [14, 0, 7, 1.25],
  [11, 0, 15, 0.95],
  [-6, 0, -18, 1.1],
  [7, 0, -18, 1.15],
];

export const MysteriousHomeEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const discoveredEvents = useGameStore((s) => s.discoveredEvents);
  const awakeningDone = useGameStore((s) => s.quests.find((q) => q.id === 'q_ch1_awakening')?.status === 'completed');
  const receivedInvitation = useGameStore((s) => Boolean(s.storyFlags.received_invitation));

  const floatingLanternsRef = useRef<THREE.Group>(null);
  const relicGlowRef = useRef<THREE.Mesh>(null);
  const waygateRingRef = useRef<THREE.Mesh>(null);

  const lanternDone = discoveredEvents.includes('evt_lanterns');
  const sundialDone = discoveredEvents.includes('evt_sundial');
  const relicDone = discoveredEvents.includes('evt_relic');

  // Register Mysterious Event 1: Levitating Porch Lanterns
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'evt_lanterns',
      label: lanternDone ? 'Lanterns Still Hum Softly' : 'Inspect Levitating Lanterns',
      position: new THREE.Vector3(-2.6, 1.2, 2.2),
      radius: 3.1,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.discoveredEvents.includes('evt_lanterns')) {
          audioEngine.playChime(1.0);
          s.recordMysteriousEvent('evt_lanterns', 'obj_inspect_lanterns');
          s.pushToast(
            'Mysterious Phenomenon I',
            'The brass lanterns float weightlessly—no chains, only warm starlight humming inside.',
            'quest'
          );
        } else {
          s.pushToast('Levitating Lanterns', 'Warm sparks orbit gently around the brass frames.', 'info');
        }
      },
    });
  }, [lanternDone]);

  // Register Mysterious Event 2: Hidden Sundial Message
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'evt_sundial',
      label: sundialDone ? 'Read Glowing Sundial Rune' : 'Examine Ancient Sundial',
      position: new THREE.Vector3(5.5, 0.8, 2.0),
      radius: 2.9,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.discoveredEvents.includes('evt_sundial')) {
          audioEngine.playChime(1.15);
          s.recordMysteriousEvent('evt_sundial', 'obj_inspect_sundial');
          s.pushToast(
            'Hidden Inscription Revealed',
            '"When starlight wakes the heirloom seal, Lanternwick\'s path shall uncoil."',
            'quest'
          );
        } else {
          s.pushToast('Sundial Rune', '"When starlight wakes the heirloom seal, Lanternwick\'s path shall uncoil."', 'info');
        }
      },
    });
  }, [sundialDone]);

  // Register Mysterious Event 3: Resonant Relic Chest under Great Oak
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'evt_relic',
      label: relicDone ? 'Relic Resonates With You' : 'Touch Humming Relic Box',
      position: new THREE.Vector3(-8.2, 0.9, -4.5),
      radius: 3.0,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.discoveredEvents.includes('evt_relic')) {
          audioEngine.playChime(1.3);
          s.recordMysteriousEvent('evt_relic', 'obj_inspect_relic');
          s.pushToast(
            'Arcane Resonance!',
            'Golden sparks leap toward your fingertips as the ancient clasp unlatches.',
            'quest'
          );
        } else {
          s.pushToast('Heirloom Relic', 'It hums softly whenever you stand close.', 'info');
        }
      },
    });
  }, [relicDone]);

  // Register Moonstone Waygate to Chapter 2 (Lanternwick Market)
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'portal_waygate',
      label: receivedInvitation ? 'Enter Moonstone Waygate → Lanternwick Market' : 'Dormant Stone Archway',
      position: new THREE.Vector3(0, 1.5, -17.5),
      radius: 3.6,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.received_invitation) {
          s.pushToast(
            'Dormant Waygate',
            awakeningDone
              ? 'Speak with Envoy Aurelia Vance by the gate first.'
              : 'Investigate the 3 mysterious events in the yard first.',
            'info'
          );
          return;
        }
        audioEngine.playDoorUnlock();
        s.completeQuestObjective('q_ch1_envoy', 'obj_enter_waygate');
        s.transitionToZone('magical_market', [0, 1.2, 18]);
      },
    });
  }, [receivedInvitation, awakeningDone]);

  const handleAureliaInteract = useMemo(
    () => () => {
      useGameStore.getState().startDialogue({
        npcId: 'aurelia',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Envoy Aurelia Vance',
            speakerTitle: 'Courier of Astralwick Academy',
            text: `Greetings, ${useGameStore.getState().customization.name}. Our brass astrolabes chimed the moment those garden lanterns rose into the dusk. Your arcane affinity has awakened.`,
            choices: [
              {
                id: 'curious',
                label: 'Who are you? What was that rune on the sundial?',
                nextNodeId: 'explain',
                effect: { affinityNpc: 'aurelia', affinityDelta: 1, storyFlag: 'asked_aurelia_lore' },
              },
              {
                id: 'eager',
                label: 'I felt the magic too. Where do I begin?',
                nextNodeId: 'explain',
                effect: { affinityNpc: 'aurelia', affinityDelta: 1, storyFlag: 'eager_student' },
              },
            ],
          },
          explain: {
            id: 'explain',
            speaker: 'Envoy Aurelia Vance',
            speakerTitle: 'Courier of Astralwick Academy',
            text: 'I bear a wax-sealed invitation from Headmistress Corvus of Astralwick Academy. Before boarding the Enchanted Express, you must acquire a bound wand and primer in Lanternwick Market.',
            nextNodeId: 'grant',
          },
          grant: {
            id: 'grant',
            speaker: 'Envoy Aurelia Vance',
            speakerTitle: 'Courier of Astralwick Academy',
            text: 'Take this Invitation. I have attuned the Moonstone Waygate just behind me—step through whenever you are ready to enter Lanternwick Market.',
            onEnterAction: 'grant_invitation',
            nextNodeId: null,
          },
        },
      });
    },
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (floatingLanternsRef.current) {
      floatingLanternsRef.current.children.forEach((child, idx) => {
        child.position.y = 2.0 + Math.sin(t * 2.0 + idx * 1.4) * 0.25;
        child.rotation.y = t * 0.5 + idx;
      });
    }
    if (relicGlowRef.current) {
      relicGlowRef.current.rotation.y = t * 1.2;
      relicGlowRef.current.position.y = 0.95 + Math.sin(t * 2.5) * 0.08;
    }
    if (waygateRingRef.current) {
      waygateRingRef.current.rotation.z = t * (receivedInvitation ? 0.9 : 0.15);
    }
  });

  const sparkleCount = quality === 'low' ? 20 : quality === 'medium' ? 50 : 95;

  return (
    <group>
      {/* Night Sky & Atmospheric Lighting */}
      <color attach="background" args={['#091022']} />
      <fog attach="fog" args={['#0b1328', 18, 56]} />
      <ambientLight intensity={0.42} color="#8ba4d6" />
      <directionalLight
        position={[14, 22, 10]}
        intensity={1.25}
        color="#c7d8ff"
        castShadow={quality !== 'low'}
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
        shadow-camera-far={55}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />

      {/* Moon */}
      <mesh position={[-22, 26, -32]}>
        <sphereGeometry args={[2.8, 24, 24]} />
        <meshBasicMaterial color="#eef2ff" />
      </mesh>

      {/* Ground Plane + Physics */}
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[52, 52]} />
          <meshStandardMaterial color="#1b2d24" roughness={0.95} />
        </mesh>
        <CuboidCollider args={[26, 0.5, 26]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Cobblestone Garden Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -2]} receiveShadow>
        <planeGeometry args={[3.4, 32]} />
        <meshStandardMaterial color="#4a4e5a" roughness={0.9} />
      </mesh>

      {/* Perimeter Stone Walls */}
      <RigidBody type="fixed">
        {/* West Wall */}
        <mesh position={[-20, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 2.2, 42]} />
          <meshStandardMaterial color="#3c4252" roughness={0.9} />
        </mesh>
        {/* East Wall */}
        <mesh position={[20, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 2.2, 42]} />
          <meshStandardMaterial color="#3c4252" roughness={0.9} />
        </mesh>
        {/* South Wall */}
        <mesh position={[0, 1.1, 20.5]} castShadow receiveShadow>
          <boxGeometry args={[41, 2.2, 1]} />
          <meshStandardMaterial color="#3c4252" roughness={0.9} />
        </mesh>
        {/* North Wall Left & Right of Gate */}
        <mesh position={[-11.5, 1.1, -20.5]} castShadow receiveShadow>
          <boxGeometry args={[18, 2.2, 1]} />
          <meshStandardMaterial color="#3c4252" roughness={0.9} />
        </mesh>
        <mesh position={[11.5, 1.1, -20.5]} castShadow receiveShadow>
          <boxGeometry args={[18, 2.2, 1]} />
          <meshStandardMaterial color="#3c4252" roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* BRAMBLEWOOD COTTAGE (Player's Mysterious Home) */}
      <group position={[0, 0, 11.5]}>
        <RigidBody type="fixed">
          {/* Main Cottage Structure */}
          <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[8.5, 4.6, 6.2]} />
            <meshStandardMaterial color="#d6cbb9" roughness={0.85} />
          </mesh>
          {/* Timber Framing Trim */}
          <mesh position={[0, 2.3, -3.12]}>
            <boxGeometry args={[8.6, 0.28, 0.14]} />
            <meshStandardMaterial color="#3c281c" roughness={0.8} />
          </mesh>
          {/* Front Porch Platform */}
          <mesh position={[0, 0.2, -3.8]} castShadow receiveShadow>
            <boxGeometry args={[5.4, 0.4, 2.0]} />
            <meshStandardMaterial color="#5b412e" roughness={0.8} />
          </mesh>
        </RigidBody>

        {/* Pitched Roof */}
        <mesh position={[0, 5.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[6.6, 3.2, 4]} />
          <meshStandardMaterial color="#2a2f42" roughness={0.85} />
        </mesh>
        {/* Chimney */}
        <mesh position={[2.6, 6.1, 1.1]} castShadow>
          <boxGeometry args={[0.9, 2.6, 0.9]} />
          <meshStandardMaterial color="#4b3f3c" roughness={0.9} />
        </mesh>

        {/* Warm Glowing Windows & Cottage Door */}
        <mesh position={[0, 1.5, -3.12]}>
          <boxGeometry args={[1.3, 2.3, 0.12]} />
          <meshStandardMaterial color="#4a2e1b" roughness={0.7} />
        </mesh>
        <mesh position={[-2.4, 2.0, -3.12]}>
          <boxGeometry args={[1.2, 1.1, 0.1]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[2.4, 2.0, -3.12]}>
          <boxGeometry args={[1.2, 1.1, 0.1]} />
          <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
        <pointLight position={[0, 2.4, -4.4]} color="#fbbf24" intensity={4.5} distance={14} decay={2} />
      </group>

      {/* MYSTERIOUS EVENT 1: Levitating Porch Lanterns */}
      <group ref={floatingLanternsRef} position={[-2.6, 0, 2.2]}>
        {[
          [-0.8, 2.0, 0.3],
          [0.2, 2.4, -0.5],
          [0.9, 1.9, 0.4],
        ].map((pos, idx) => (
          <group key={idx} position={pos as [number, number, number]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.16, 0.12, 0.38, 6]} />
              <meshStandardMaterial color="#b45309" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.8} toneMapped={false} />
            </mesh>
          </group>
        ))}
        <pointLight position={[0, 2.2, 0]} color="#fbbf24" intensity={lanternDone ? 3 : 5} distance={10} decay={2} />
      </group>

      {/* MYSTERIOUS EVENT 2: Ancient Glowing Sundial */}
      <group position={[5.5, 0, 2.0]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.55, 0.72, 0.9, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.85} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 0.94, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3, 0.52, 24]} />
          <meshStandardMaterial
            color={sundialDone ? '#34d399' : '#38bdf8'}
            emissive={sundialDone ? '#10b981' : '#38bdf8'}
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
        <pointLight position={[0, 1.3, 0]} color={sundialDone ? '#34d399' : '#38bdf8'} intensity={3.2} distance={8} decay={2} />
      </group>

      {/* MYSTERIOUS EVENT 3: Humming Relic Box under Great Oak */}
      <group position={[-8.2, 0, -4.5]}>
        <RigidBody type="fixed">
          {/* Great Oak Trunk */}
          <mesh position={[-1.4, 2.2, -1.2]} castShadow>
            <cylinderGeometry args={[0.5, 0.78, 4.4, 10]} />
            <meshStandardMaterial color="#3b281d" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.95, 0.65, 0.65]} />
            <meshStandardMaterial color="#4c2c1a" roughness={0.6} />
          </mesh>
        </RigidBody>
        {/* Great Oak Canopy */}
        <mesh position={[-1.4, 5.1, -1.2]} castShadow>
          <dodecahedronGeometry args={[2.8, 1]} />
          <meshStandardMaterial color="#1f422b" roughness={0.9} />
        </mesh>
        {/* Glowing Relic Core */}
        <mesh ref={relicGlowRef} position={[0, 0.95, 0]}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial
            color={relicDone ? '#fbbf24' : '#f472b6'}
            emissive={relicDone ? '#fbbf24' : '#ec4899'}
            emissiveIntensity={2.5}
            toneMapped={false}
          />
        </mesh>
        <pointLight position={[0, 1.1, 0]} color={relicDone ? '#fbbf24' : '#f472b6'} intensity={3.5} distance={9} decay={2} />
      </group>

      {/* Surrounding Stylized Trees */}
      {TREE_POSITIONS.map(([x, y, z, scale], i) => (
        <group key={i} position={[x, y, z]} scale={scale}>
          <RigidBody type="fixed">
            <mesh position={[0, 1.6, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.38, 3.2, 8]} />
              <meshStandardMaterial color="#3a271c" roughness={0.95} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 4.1, 0]} castShadow>
            <coneGeometry args={[1.9, 4.2, 7]} />
            <meshStandardMaterial color="#193829" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Collectible Starlight Shards & Herbs */}
      <CollectibleItem
        worldObjId="home_shard_1"
        itemId="starlight_shard"
        label="Starlight Shard"
        position={[7.5, 1.0, 8.5]}
      />
      <CollectibleItem
        worldObjId="home_shard_2"
        itemId="starlight_shard"
        label="Starlight Shard"
        position={[-9.5, 1.0, 5.0]}
      />
      <CollectibleItem
        worldObjId="home_herb_1"
        itemId="moonpetal_herb"
        label="Moonpetal Sprig"
        position={[8.2, 0.7, -5.5]}
        color="#34d399"
        kind="herb"
      />
      <CollectibleItem
        worldObjId="home_astrolabe"
        itemId="brass_astrolabe_charm"
        label="Pocket Astrolabe"
        position={[-5.2, 1.0, 11.2]}
        color="#fbbf24"
        kind="astrolabe"
      />

      {/* Envoy Aurelia Vance (Arrives once the 3 mysterious events are discovered) */}
      {awakeningDone && (
        <NpcCharacter
          id="aurelia"
          name="Envoy Aurelia Vance"
          title="Astralwick Courier"
          position={[0, 0, -13.5]}
          rotationY={0}
          robeColor="#1e3a5f"
          accentColor="#d4af37"
          hairColor="#5b2c1d"
          hasOwlConstruct
          interactLabel="Speak with Envoy Aurelia"
          onInteract={handleAureliaInteract}
        />
      )}

      {/* Moonstone Waygate (Portal to Lanternwick Market) */}
      <group position={[0, 0, -17.5]}>
        <RigidBody type="fixed">
          <mesh position={[-1.9, 2.1, 0]} castShadow>
            <boxGeometry args={[0.7, 4.2, 0.8]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
          <mesh position={[1.9, 2.1, 0]} castShadow>
            <boxGeometry args={[0.7, 4.2, 0.8]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
          <mesh position={[0, 4.35, 0]} castShadow>
            <boxGeometry args={[4.8, 0.7, 0.9]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
        </RigidBody>

        <mesh ref={waygateRingRef} position={[0, 2.1, 0]}>
          <torusGeometry args={[1.45, 0.09, 10, 32]} />
          <meshStandardMaterial
            color={receivedInvitation ? '#38bdf8' : '#475569'}
            emissive={receivedInvitation ? '#38bdf8' : '#1e293b'}
            emissiveIntensity={receivedInvitation ? 2.4 : 0.3}
            toneMapped={false}
          />
        </mesh>

        {receivedInvitation && (
          <mesh position={[0, 2.1, 0]}>
            <circleGeometry args={[1.38, 28]} />
            <meshBasicMaterial color="#7dd3fc" transparent opacity={0.35} side={THREE.DoubleSide} />
          </mesh>
        )}

        <pointLight
          position={[0, 2.2, 0.6]}
          color={receivedInvitation ? '#38bdf8' : '#64748b'}
          intensity={receivedInvitation ? 6 : 1}
          distance={12}
          decay={2}
        />
      </group>

      {/* Atmospheric Fireflies / Stardust */}
      <Sparkles count={sparkleCount} scale={[34, 6, 34]} position={[0, 3, 0]} size={2.2} speed={0.4} color="#fde68a" />
    </group>
  );
};
