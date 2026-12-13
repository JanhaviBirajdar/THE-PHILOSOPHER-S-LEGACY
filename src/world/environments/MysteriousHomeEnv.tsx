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
import { getCobbleTexture, getForestGroundTexture, getStoneTexture, getWoodTexture } from '../materials/ProceduralTextures';
import { FlickeringCandle, VolumetricBeam, WallBrazier } from '../materials/CinematicAtmosphere';

const TREE_POSITIONS: [number, number, number, number][] = [
  [-13, 0, -10, 1.3],
  [-15, 0, 4, 1.15],
  [-12, 0, 15, 1.25],
  [13, 0, -9, 1.2],
  [15, 0, 7, 1.35],
  [12, 0, 16, 1.1],
  [-6.5, 0, -18, 1.25],
  [6.5, 0, -18, 1.2],
];

export const MysteriousHomeEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const discoveredEvents = useGameStore((s) => s.discoveredEvents);
  const awakeningDone = useGameStore((s) => s.quests.find((q) => q.id === 'q_ch1_awakening')?.status === 'completed');
  const receivedInvitation = useGameStore((s) => Boolean(s.storyFlags.received_invitation));

  const floatingLanternsRef = useRef<THREE.Group>(null);
  const relicGlowRef = useRef<THREE.Mesh>(null);
  const waygateRingRef = useRef<THREE.Mesh>(null);

  const groundTex = useMemo(() => getForestGroundTexture(10, 10), []);
  const cobbleTex = useMemo(() => getCobbleTexture(2, 10), []);
  const stoneTex = useMemo(() => getStoneTexture(5, 2, '#44464b'), []);
  const wallPlasterTex = useMemo(() => getStoneTexture(3, 2, '#696257'), []);
  const woodTex = useMemo(() => getWoodTexture(2, 2, '#3a2518'), []);
  const barkTex = useMemo(() => getWoodTexture(1, 3, '#2b1e16'), []);

  const lanternDone = discoveredEvents.includes('evt_lanterns');
  const sundialDone = discoveredEvents.includes('evt_sundial');
  const relicDone = discoveredEvents.includes('evt_relic');

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'evt_lanterns',
      label: lanternDone ? 'Lanterns Still Hum Softly' : 'Inspect Levitating Brass Lanterns',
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
            'The wrought-iron lanterns float weightlessly—only warm candlelight breathing inside.',
            'quest'
          );
        } else {
          s.pushToast('Levitating Lanterns', 'Warm sparks orbit gently inside the leaded glass.', 'info');
        }
      },
    });
  }, [lanternDone]);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'evt_sundial',
      label: sundialDone ? 'Read Glowing Sundial Rune' : 'Examine Weathered Sundial',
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
            '"When moonlight wakes the heirloom seal, Lanternwick\'s path shall uncoil."',
            'quest'
          );
        } else {
          s.pushToast('Sundial Rune', '"When moonlight wakes the heirloom seal, Lanternwick\'s path shall uncoil."', 'info');
        }
      },
    });
  }, [sundialDone]);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'evt_relic',
      label: relicDone ? 'Relic Resonates With You' : 'Touch Humming Relic Chest',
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
            'Golden dust leaps toward your fingers as the tarnished brass clasp unlatches.',
            'quest'
          );
        } else {
          s.pushToast('Heirloom Relic', 'It hums softly whenever you stand close.', 'info');
        }
      },
    });
  }, [relicDone]);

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
              : 'Investigate the 3 mysterious phenomena in the yard first.',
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
            text: `Good evening, ${useGameStore.getState().customization.name}. Our brass astrolabes chimed the instant those manor lanterns lifted into the night mist. Your arcane gift has awakened.`,
            choices: [
              {
                id: 'curious',
                label: 'Who are you? What was carved on the garden sundial?',
                nextNodeId: 'explain',
                effect: { affinityNpc: 'aurelia', affinityDelta: 1, storyFlag: 'asked_aurelia_lore' },
              },
              {
                id: 'eager',
                label: 'I felt the magic stir too. Where does my journey begin?',
                nextNodeId: 'explain',
                effect: { affinityNpc: 'aurelia', affinityDelta: 1, storyFlag: 'eager_student' },
              },
            ],
          },
          explain: {
            id: 'explain',
            speaker: 'Envoy Aurelia Vance',
            speakerTitle: 'Courier of Astralwick Academy',
            text: 'I bear a wax-sealed parchment from Headmistress Corvus of Astralwick Academy. Before boarding the Enchanted Express, you must acquire a wand and grimoire in Lanternwick Market.',
            nextNodeId: 'grant',
          },
          grant: {
            id: 'grant',
            speaker: 'Envoy Aurelia Vance',
            speakerTitle: 'Courier of Astralwick Academy',
            text: 'Take this Invitation. I have unlocked the Moonstone Archway just behind me—step through whenever you are ready to walk Lanternwick\'s cobbles.',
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
        child.position.y = 1.9 + Math.sin(t * 1.8 + idx * 1.3) * 0.2;
        child.rotation.y = t * 0.4 + idx;
      });
    }
    if (relicGlowRef.current) {
      relicGlowRef.current.rotation.y = t * 0.9;
      relicGlowRef.current.position.y = 0.88 + Math.sin(t * 2.2) * 0.06;
    }
    if (waygateRingRef.current) {
      waygateRingRef.current.rotation.z = t * (receivedInvitation ? 0.65 : 0.1);
    }
  });

  const sparkleCount = quality === 'low' ? 18 : quality === 'medium' ? 42 : 78;

  return (
    <group>
      {/* Cold Moonlit Mist Atmosphere */}
      <color attach="background" args={['#070a12']} />
      <fogExp2 attach="fog" args={['#0b101b', 0.036]} />
      <ambientLight intensity={0.28} color="#7c90b2" />
      <directionalLight
        position={[14, 24, 12]}
        intensity={1.15}
        color="#b8cbe8"
        castShadow={quality !== 'low'}
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
        shadow-camera-far={55}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />

      {/* Pale Full Moon */}
      <mesh position={[-22, 26, -34]}>
        <sphereGeometry args={[2.5, 24, 24]} />
        <meshBasicMaterial color="#dfe6f2" />
      </mesh>
      <VolumetricBeam position={[-5, 8, -4]} rotation={[0.15, 0, -0.2]} color="#9ab3d8" height={16} radius={4.5} opacity={0.04} />

      {/* Textured Forest Floor + Physics */}
      <RigidBody type="fixed" colliders={false} friction={0.85}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[52, 52]} />
          <meshStandardMaterial
            map={groundTex.map}
            bumpMap={groundTex.bumpMap}
            bumpScale={0.04}
            roughness={0.95}
          />
        </mesh>
        <CuboidCollider args={[26, 0.5, 26]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Damp Cobblestone Manor Path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -2]} receiveShadow>
        <planeGeometry args={[3.4, 32]} />
        <meshStandardMaterial
          map={cobbleTex.map}
          bumpMap={cobbleTex.bumpMap}
          bumpScale={0.035}
          roughness={0.55}
          metalness={0.1}
        />
      </mesh>

      {/* Weathered Stone Garden Walls & Wrought-Iron Coping */}
      <RigidBody type="fixed">
        <mesh position={[-20, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 2.3, 42]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[20, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 2.3, 42]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.15, 20.5]} castShadow receiveShadow>
          <boxGeometry args={[41, 2.3, 1.1]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[-11.5, 1.15, -20.5]} castShadow receiveShadow>
          <boxGeometry args={[18, 2.3, 1.1]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[11.5, 1.15, -20.5]} castShadow receiveShadow>
          <boxGeometry args={[18, 2.3, 1.1]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* VICTORIAN STONE-AND-TIMBER MANOR COTTAGE */}
      <group position={[0, 0, 11.5]}>
        <RigidBody type="fixed">
          {/* Lower Stone Foundation */}
          <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[9.0, 2.2, 6.4]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.88} />
          </mesh>
          {/* Upper Half-Timbered Tudor Story */}
          <mesh position={[0, 3.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[9.3, 2.5, 6.7]} />
            <meshStandardMaterial map={wallPlasterTex.map} bumpMap={wallPlasterTex.bumpMap} bumpScale={0.03} roughness={0.9} />
          </mesh>
          {/* Oak Timber Beams */}
          {[-4.55, -1.6, 1.6, 4.55].map((bx, i) => (
            <mesh key={i} position={[bx, 3.4, -3.38]}>
              <boxGeometry args={[0.22, 2.5, 0.12]} />
              <meshStandardMaterial map={woodTex.map} roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 2.2, -3.38]}>
            <boxGeometry args={[9.4, 0.24, 0.16]} />
            <meshStandardMaterial map={woodTex.map} roughness={0.8} />
          </mesh>
          {/* Stone Porch Steps */}
          <mesh position={[0, 0.18, -3.85]} castShadow receiveShadow>
            <boxGeometry args={[5.4, 0.36, 1.8]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.85} />
          </mesh>
        </RigidBody>

        {/* Steep Slate Gabled Roof */}
        <mesh position={[0, 6.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[7.2, 3.5, 4]} />
          <meshStandardMaterial color="#181b22" roughness={0.82} />
        </mesh>
        {/* Stone Chimney Stack */}
        <mesh position={[2.8, 6.4, 1.1]} castShadow>
          <boxGeometry args={[0.95, 3.0, 0.95]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>

        {/* Carved Oak Front Door & Warm Leaded Windows */}
        <mesh position={[0, 1.35, -3.22]}>
          <boxGeometry args={[1.25, 2.25, 0.14]} />
          <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.75} />
        </mesh>
        {[
          [-2.6, 1.35, -3.22],
          [2.6, 1.35, -3.22],
          [-2.8, 3.4, -3.36],
          [0, 3.4, -3.36],
          [2.8, 3.4, -3.36],
        ].map(([wx, wy, wz], idx) => (
          <group key={idx} position={[wx, wy, wz]}>
            <mesh>
              <boxGeometry args={[1.15, 1.25, 0.08]} />
              <meshStandardMaterial color="#ffb85c" emissive="#e58927" emissiveIntensity={1.4} />
            </mesh>
            {/* Window Mullion Crossbars */}
            <mesh position={[0, 0, -0.05]}>
              <boxGeometry args={[1.2, 0.07, 0.04]} />
              <meshStandardMaterial color="#1b1917" />
            </mesh>
            <mesh position={[0, 0, -0.05]}>
              <boxGeometry args={[0.07, 1.3, 0.04]} />
              <meshStandardMaterial color="#1b1917" />
            </mesh>
          </group>
        ))}

        <WallBrazier position={[-1.05, 1.9, -3.45]} intensity={3.8} />
        <WallBrazier position={[1.05, 1.9, -3.45]} intensity={3.8} />
        <FlickeringCandle position={[-2.2, 0.56, -4.4]} withLight={false} />
        <FlickeringCandle position={[2.2, 0.56, -4.4]} withLight={false} />
      </group>

      {/* MYSTERIOUS EVENT 1: Levitating Brass & Glass Lanterns */}
      <group ref={floatingLanternsRef} position={[-2.6, 0, 2.2]}>
        {[
          [-0.8, 1.9, 0.3],
          [0.2, 2.3, -0.5],
          [0.9, 1.8, 0.4],
        ].map((pos, idx) => (
          <group key={idx} position={pos as [number, number, number]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.15, 0.12, 0.38, 6]} />
              <meshStandardMaterial color="#8f6c32" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.08, 10, 10]} />
              <meshStandardMaterial color="#ffcf70" emissive="#ff9f2e" emissiveIntensity={2.8} toneMapped={false} />
            </mesh>
          </group>
        ))}
        <pointLight position={[0, 2.2, 0]} color="#ffb85c" intensity={lanternDone ? 3 : 4.6} distance={10} decay={2} />
      </group>

      {/* MYSTERIOUS EVENT 2: Carved Stone Sundial Pedestal */}
      <group position={[5.5, 0, 2.0]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.48, 0.68, 0.9, 12]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.9} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.26, 0.46, 24]} />
          <meshStandardMaterial
            color={sundialDone ? '#7fb88c' : '#8cb3d9'}
            emissive={sundialDone ? '#4d8c5a' : '#5e88b5'}
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
        <pointLight position={[0, 1.3, 0]} color={sundialDone ? '#7fb88c' : '#8cb3d9'} intensity={2.6} distance={8} decay={2} />
      </group>

      {/* MYSTERIOUS EVENT 3: Heirloom Relic Chest beneath Great Gnarled Oak */}
      <group position={[-8.2, 0, -4.5]}>
        <RigidBody type="fixed">
          <mesh position={[-1.4, 2.4, -1.2]} castShadow>
            <cylinderGeometry args={[0.52, 0.88, 4.8, 10]} />
            <meshStandardMaterial map={barkTex.map} bumpMap={barkTex.bumpMap} bumpScale={0.05} roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[0.92, 0.62, 0.62]} />
            <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.65} />
          </mesh>
        </RigidBody>
        <mesh position={[-1.4, 5.4, -1.2]} castShadow>
          <dodecahedronGeometry args={[3.1, 1]} />
          <meshStandardMaterial color="#18271b" roughness={0.94} />
        </mesh>
        <mesh ref={relicGlowRef} position={[0, 0.88, 0]}>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial
            color="#e5b95c"
            emissive="#c98b32"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
        <pointLight position={[0, 1.1, 0]} color="#e5b95c" intensity={3.0} distance={9} decay={2} />
      </group>

      {/* Realistic Dark Pine & Cypress Trees */}
      {TREE_POSITIONS.map(([x, y, z, scale], i) => (
        <group key={i} position={[x, y, z]} scale={scale}>
          <RigidBody type="fixed">
            <mesh position={[0, 1.8, 0]} castShadow>
              <cylinderGeometry args={[0.22, 0.4, 3.6, 8]} />
              <meshStandardMaterial map={barkTex.map} bumpMap={barkTex.bumpMap} bumpScale={0.04} roughness={0.95} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 3.7, 0]} castShadow>
            <coneGeometry args={[1.8, 3.2, 8]} />
            <meshStandardMaterial color="#132117" roughness={0.92} />
          </mesh>
          <mesh position={[0, 5.2, 0]} castShadow>
            <coneGeometry args={[1.35, 2.8, 8]} />
            <meshStandardMaterial color="#16271b" roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Collectibles */}
      <CollectibleItem worldObjId="home_shard_1" itemId="starlight_shard" label="Starlight Shard" position={[7.5, 1.0, 8.5]} color="#e5c17b" />
      <CollectibleItem worldObjId="home_shard_2" itemId="starlight_shard" label="Starlight Shard" position={[-9.5, 1.0, 5.0]} color="#e5c17b" />
      <CollectibleItem worldObjId="home_herb_1" itemId="moonpetal_herb" label="Moonpetal Sprig" position={[8.2, 0.7, -5.5]} color="#7fb88c" kind="herb" />
      <CollectibleItem worldObjId="home_astrolabe" itemId="brass_astrolabe_charm" label="Pocket Astrolabe" position={[-5.2, 1.0, 11.2]} color="#c9a155" kind="astrolabe" />

      {/* Envoy Aurelia Vance */}
      {awakeningDone && (
        <NpcCharacter
          id="aurelia"
          name="Envoy Aurelia Vance"
          title="Astralwick Courier"
          position={[0, 0, -13.5]}
          rotationY={0}
          robeColor="#1d2b3a"
          accentColor="#b9934c"
          hairColor="#3d2218"
          hasOwlConstruct
          interactLabel="Speak with Envoy Aurelia"
          onInteract={handleAureliaInteract}
        />
      )}

      {/* Moonstone Stone Waygate */}
      <group position={[0, 0, -17.5]}>
        <RigidBody type="fixed">
          <mesh position={[-2.0, 2.2, 0]} castShadow>
            <boxGeometry args={[0.85, 4.4, 0.9]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.88} />
          </mesh>
          <mesh position={[2.0, 2.2, 0]} castShadow>
            <boxGeometry args={[0.85, 4.4, 0.9]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.88} />
          </mesh>
          <mesh position={[0, 4.5, 0]} castShadow>
            <boxGeometry args={[5.2, 0.85, 1.0]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.88} />
          </mesh>
        </RigidBody>

        <mesh ref={waygateRingRef} position={[0, 2.15, 0]}>
          <torusGeometry args={[1.45, 0.085, 10, 32]} />
          <meshStandardMaterial
            color={receivedInvitation ? '#90b4d8' : '#3a3d45'}
            emissive={receivedInvitation ? '#608bb8' : '#181a1f'}
            emissiveIntensity={receivedInvitation ? 2.0 : 0.25}
            toneMapped={false}
          />
        </mesh>

        {receivedInvitation && (
          <mesh position={[0, 2.15, 0]}>
            <circleGeometry args={[1.38, 28]} />
            <meshBasicMaterial color="#8fb4d9" transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
        )}

        <pointLight
          position={[0, 2.2, 0.6]}
          color={receivedInvitation ? '#90b4d8' : '#4a5568'}
          intensity={receivedInvitation ? 5 : 1}
          distance={12}
          decay={2}
        />
      </group>

      <Sparkles count={sparkleCount} scale={[34, 6, 34]} position={[0, 3, 0]} size={1.6} speed={0.25} color="#dfc283" />
    </group>
  );
};
