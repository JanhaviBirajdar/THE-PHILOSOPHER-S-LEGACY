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
import { NpcCharacter } from '../../characters/npcs/NpcCharacter';
import { getClothTexture, getStoneTexture, getWoodTexture } from '../materials/ProceduralTextures';
import { FlickeringCandle, WallBrazier } from '../materials/CinematicAtmosphere';

const SCENERY_ITEMS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: (i % 2 === 0 ? -1 : 1) * (14 + (i % 4) * 5.5),
  zStart: -50 + i * 6.2,
  isMountain: i % 3 === 0,
  scale: 1.05 + (i % 3) * 0.48,
}));

export const EnchantedTrainEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const couplingFixed = useGameStore((s) => Boolean(s.storyFlags.train_coupling_fixed));
  const metStudents = useGameStore((s) => (s.storyFlags.met_mira ? 1 : 0) + (s.storyFlags.met_caelum ? 1 : 0));

  const mahoganyTex = useMemo(() => getWoodTexture(3, 6, '#3b1e16'), []);
  const floorWoodTex = useMemo(() => getWoodTexture(2, 8, '#2d1c13'), []);
  const velvetTex = useMemo(() => getClothTexture('#3f191d'), []);
  const stoneTex = useMemo(() => getStoneTexture(4, 2, '#34363c'), []);

  const sceneryRefs = useRef<(THREE.Group | null)[]>([]);
  const couplingSparkRef = useRef<THREE.Mesh>(null);
  const steamGroupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const fixCoupling = () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.train_coupling_fixed) {
        audioEngine.playChime(1.25);
        s.setStoryFlag('train_coupling_fixed', true);
        s.completeQuestObjective('q_ch3_express', 'obj_repair_coupling');
        s.pushToast(
          'Engine Coupling Restored!',
          'The Express surges forward toward Astralwick Station. Step out to the front platform!',
          'quest'
        );
        s.saveGame(false);
      }
    };

    const unsubTarget = worldRegistry.registerSpellTarget({
      id: 'train_engine_coupling',
      position: new THREE.Vector3(0, 1.1, -14.2),
      radius: 2.3,
      acceptedSpells: ['reparo'],
      onHit: fixCoupling,
    });

    const unsubCast = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if (spellId !== 'reparo') return;
      if (Math.hypot(origin[0], origin[2] - -14.2) <= 6.0) fixCoupling();
    });

    return () => {
      unsubTarget();
      unsubCast();
    };
  }, []);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'train_arrival_gate',
      label: couplingFixed ? 'Disembark at Station → Astralwick Castle' : 'Locomotive Bulkhead (Repair Coupling First)',
      position: new THREE.Vector3(0, 1.3, -19.2),
      radius: 3.4,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.train_coupling_fixed) {
          s.pushToast(
            'Coupling Fractured',
            'Find the Repair Folio in the luggage car, then cast Reparo (3 + F) on the sparking Engine Coupling!',
            'info'
          );
          return;
        }
        audioEngine.playDoorUnlock();
        s.transitionToZone('astralwick_castle', [0, 1.2, 18]);
      },
    });
  }, [couplingFixed]);

  const handleMira = useMemo(
    () => () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.met_mira) {
        s.setStoryFlag('met_mira', true);
        s.incrementQuestObjective('q_ch3_express', 'obj_meet_students', 1);
      }
      s.startDialogue({
        npcId: 'mira',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Mira Linwood',
            speakerTitle: 'First-Year Scholar',
            text: `Hello! You must be ${s.customization.name}. Did you feel the carriage lurch when we entered the valley? The Conductor\'s Brass Key slipped behind the rear luggage bench!`,
            choices: [
              {
                id: 'rumor',
                label: 'Have you heard rumors about what awaits at Astralwick?',
                nextNodeId: 'rumor_reply',
                effect: { affinityNpc: 'mira', affinityDelta: 1 },
              },
              {
                id: 'thanks',
                label: 'I\'ll recover the key and help mend the engine.',
                nextNodeId: 'helpful',
                effect: { affinityNpc: 'mira', affinityDelta: 1 },
              },
            ],
          },
          rumor_reply: {
            id: 'rumor_reply',
            speaker: 'Mira Linwood',
            speakerTitle: 'First-Year Scholar',
            text: 'Word says Headmistress Corvus sealed a priceless alchemical relic deep beneath the castle vaults this autumn—and a cloaked stranger has been asking after it.',
            nextNodeId: null,
          },
          helpful: {
            id: 'helpful',
            speaker: 'Mira Linwood',
            speakerTitle: 'First-Year Scholar',
            text: 'Speak with Caelum in the forward compartment too—he carries a Restoration Folio.',
            nextNodeId: null,
          },
        },
      });
    },
    []
  );

  const handleCaelum = useMemo(
    () => () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.met_caelum) {
        s.setStoryFlag('met_caelum', true);
        s.incrementQuestObjective('q_ch3_express', 'obj_meet_students', 1);
      }
      s.startDialogue({
        npcId: 'caelum',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Caelum Voss',
            speakerTitle: 'First-Year Artificer',
            text: 'Right on time! The forward steam coupling snapped in the frost. Collect the Artificer\'s Repair Folio from the luggage rack—it teaches Reparo.',
            choices: [
              {
                id: 'ask_reparo',
                label: 'How do I cast Reparo once I read the folio?',
                nextNodeId: 'tip',
                effect: { affinityNpc: 'caelum', affinityDelta: 1 },
              },
              {
                id: 'go',
                label: 'I will repair the coupling right away.',
                nextNodeId: null,
                effect: { affinityNpc: 'caelum', affinityDelta: 1 },
              },
            ],
          },
          tip: {
            id: 'tip',
            speaker: 'Caelum Voss',
            speakerTitle: 'First-Year Artificer',
            text: 'Press 3 to select Reparo, aim toward the sparking brass coupling near the locomotive bulkhead, and press F or click.',
            nextNodeId: null,
          },
        },
      });
    },
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const speed = couplingFixed ? 24 : 9;

    sceneryRefs.current.forEach((grp) => {
      if (!grp) return;
      grp.position.z += speed * dt;
      if (grp.position.z > 58) grp.position.z = -58;
    });

    if (couplingSparkRef.current) {
      couplingSparkRef.current.rotation.y = t * 2.5;
      couplingSparkRef.current.scale.setScalar(couplingFixed ? 0.65 : 1 + Math.sin(t * 9) * 0.18);
    }

    if (steamGroupRef.current) {
      steamGroupRef.current.children.forEach((puff, i) => {
        const cycle = (t * 0.9 + i * 0.35) % 2.2;
        puff.position.y = 4.2 + cycle * 2.2;
        puff.position.z = -24 + cycle * 6.5;
        const s = 0.55 + cycle * 0.85;
        puff.scale.setScalar(s);
      });
    }
  });

  const sparkleCount = quality === 'low' ? 18 : quality === 'medium' ? 40 : 75;

  return (
    <group>
      <color attach="background" args={['#090e1a']} />
      <fogExp2 attach="fog" args={['#0d1424', 0.025]} />
      <ambientLight intensity={0.35} color="#8ba0c4" />
      <directionalLight position={[16, 24, 12]} intensity={1.15} color="#cbd8ed" castShadow={quality !== 'low'} />

      {/* Misty Alpine Terrain & Iron Railway Bed */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.8, 0]}>
        <planeGeometry args={[150, 150]} />
        <meshStandardMaterial color="#141a24" roughness={0.95} />
      </mesh>
      {/* Iron Track Rails */}
      {[-1.5, 1.5].map((rx, i) => (
        <mesh key={i} position={[rx, -0.35, -2]}>
          <boxGeometry args={[0.14, 0.14, 90]} />
          <meshStandardMaterial color="#3c4048" metalness={0.85} roughness={0.35} />
        </mesh>
      ))}

      {/* Moving Mountain Peaks & Alpine Pines */}
      {SCENERY_ITEMS.map((item, idx) => (
        <group
          key={item.id}
          ref={(el) => {
            sceneryRefs.current[idx] = el;
          }}
          position={[item.x, -0.8, item.zStart]}
          scale={item.scale}
        >
          {item.isMountain ? (
            <mesh position={[0, 8, 0]}>
              <coneGeometry args={[7.5, 16, 5]} />
              <meshStandardMaterial map={stoneTex.map} color="#262e3d" roughness={0.95} />
            </mesh>
          ) : (
            <group>
              <mesh position={[0, 1.6, 0]}>
                <cylinderGeometry args={[0.22, 0.35, 3.2, 7]} />
                <meshStandardMaterial color="#2b1e16" />
              </mesh>
              <mesh position={[0, 4.1, 0]}>
                <coneGeometry args={[1.8, 4.6, 7]} />
                <meshStandardMaterial color="#122119" />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* VINTAGE CARRIAGE FLOOR & COLLIDER */}
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <mesh position={[0, 0, -0.5]} receiveShadow>
          <boxGeometry args={[6.8, 0.5, 42]} />
          <meshStandardMaterial map={floorWoodTex.map} bumpMap={floorWoodTex.bumpMap} bumpScale={0.03} roughness={0.8} />
        </mesh>
        <CuboidCollider args={[3.4, 0.25, 21]} position={[0, 0, -0.5]} />
      </RigidBody>

      {/* Crimson Woven Runner Carpet */}
      <mesh position={[0, 0.26, 0]} receiveShadow>
        <boxGeometry args={[2.1, 0.02, 40]} />
        <meshStandardMaterial map={velvetTex.map} bumpMap={velvetTex.bumpMap} bumpScale={0.02} roughness={0.9} />
      </mesh>

      {/* Mahogany Carriage Walls & Window Mullions */}
      <RigidBody type="fixed">
        <mesh position={[-3.3, 0.9, -0.5]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 1.3, 42]} />
          <meshStandardMaterial map={mahoganyTex.map} bumpMap={mahoganyTex.bumpMap} bumpScale={0.03} roughness={0.65} />
        </mesh>
        <mesh position={[3.3, 0.9, -0.5]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 1.3, 42]} />
          <meshStandardMaterial map={mahoganyTex.map} bumpMap={mahoganyTex.bumpMap} bumpScale={0.03} roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.8, 20.4]} castShadow>
          <boxGeometry args={[7.0, 3.6, 0.5]} />
          <meshStandardMaterial map={mahoganyTex.map} roughness={0.7} />
        </mesh>
        <mesh position={[-2.1, 1.8, -21.2]} castShadow>
          <boxGeometry args={[2.6, 3.6, 0.5]} />
          <meshStandardMaterial color="#1b1d22" metalness={0.5} roughness={0.55} />
        </mesh>
        <mesh position={[2.1, 1.8, -21.2]} castShadow>
          <boxGeometry args={[2.6, 3.6, 0.5]} />
          <meshStandardMaterial color="#1b1d22" metalness={0.5} roughness={0.55} />
        </mesh>
      </RigidBody>

      {/* Brass Sconces & Overhead Timber Ribs */}
      {[-16, -10, -4, 2, 8, 14].map((zPos, i) => (
        <group key={i} position={[0, 0, zPos]}>
          <mesh position={[-3.3, 2.3, 0]} castShadow>
            <boxGeometry args={[0.35, 2.0, 0.55]} />
            <meshStandardMaterial map={mahoganyTex.map} roughness={0.7} />
          </mesh>
          <mesh position={[3.3, 2.3, 0]} castShadow>
            <boxGeometry args={[0.35, 2.0, 0.55]} />
            <meshStandardMaterial map={mahoganyTex.map} roughness={0.7} />
          </mesh>
          <mesh position={[0, 3.35, 0]}>
            <boxGeometry args={[6.9, 0.25, 0.55]} />
            <meshStandardMaterial map={mahoganyTex.map} roughness={0.75} />
          </mesh>
          <FlickeringCandle position={[-2.95, 2.05, 0]} scale={0.7} lightIntensity={2.2} />
          <FlickeringCandle position={[2.95, 2.05, 0]} scale={0.7} withLight={false} />
        </group>
      ))}

      {/* Locomotive Boiler & Volumetric Steam Plume Ahead */}
      <group position={[0, 1.4, -24.5]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.45, 1.45, 5.5, 16]} />
          <meshStandardMaterial color="#181a1f" metalness={0.65} roughness={0.42} />
        </mesh>
        <mesh position={[0, 1.8, -1.2]}>
          <cylinderGeometry args={[0.35, 0.45, 1.6, 12]} />
          <meshStandardMaterial color="#111317" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
      <group ref={steamGroupRef}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 4.2, -24]}>
            <sphereGeometry args={[0.75, 10, 10]} />
            <meshStandardMaterial color="#8d99ae" transparent opacity={0.18} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* Velvet Compartment Benches */}
      {[12, 6, -1, -7].map((zPos, i) => (
        <RigidBody key={i} type="fixed">
          <mesh position={[-2.2, 0.65, zPos]} castShadow>
            <boxGeometry args={[1.4, 0.8, 1.6]} />
            <meshStandardMaterial map={velvetTex.map} bumpMap={velvetTex.bumpMap} bumpScale={0.02} roughness={0.88} />
          </mesh>
          <mesh position={[2.2, 0.65, zPos]} castShadow>
            <boxGeometry args={[1.4, 0.8, 1.6]} />
            <meshStandardMaterial map={velvetTex.map} bumpMap={velvetTex.bumpMap} bumpScale={0.02} roughness={0.88} />
          </mesh>
        </RigidBody>
      ))}

      <NpcCharacter
        id="mira"
        name="Mira Linwood"
        title={`First-Year Scholar (${metStudents}/2 met)`}
        position={[-1.6, 0.25, 10.2]}
        rotationY={Math.PI * 0.3}
        robeColor="#1d2430"
        accentColor="#b9934c"
        hairColor="#3e2418"
        interactLabel="Talk to Mira Linwood"
        onInteract={handleMira}
      />

      <NpcCharacter
        id="caelum"
        name="Caelum Voss"
        title="First-Year Artificer"
        position={[1.7, 0.25, 1.2]}
        rotationY={-Math.PI * 0.35}
        robeColor="#1b2b22"
        accentColor="#b9934c"
        hairColor="#1c1917"
        interactLabel="Talk to Caelum Voss"
        onInteract={handleCaelum}
      />

      {/* Collectibles */}
      <CollectibleItem worldObjId="train_conductors_key" itemId="conductors_key" label="Conductor's Brass Key" position={[-2.1, 1.2, 16.5]} color="#c9a155" kind="key" />
      <CollectibleItem worldObjId="train_repair_folio" itemId="manual_restoration" label="Artificer's Repair Folio (Teaches Reparo)" position={[2.0, 1.35, -7.0]} color="#7fb88c" kind="book" />
      <CollectibleItem worldObjId="train_cipher_note" itemId="alchemist_cipher" label="Alchemist's Cipher Note" position={[-2.0, 1.3, -1.0]} color="#e5c17b" kind="astrolabe" />
      <CollectibleItem worldObjId="train_shard_1" itemId="starlight_shard" label="Starlight Shard" position={[2.1, 1.2, 12.0]} color="#e5c17b" />

      {/* Fractured Brass Engine Coupling */}
      <group position={[0, 0.25, -14.2]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.55, 0.65, 1.0, 12]} />
            <meshStandardMaterial color="#8f6c32" metalness={0.78} roughness={0.35} />
          </mesh>
        </RigidBody>
        <mesh ref={couplingSparkRef} position={[0, 1.25, 0]}>
          <octahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial
            color={couplingFixed ? '#7fb88c' : '#e08434'}
            emissive={couplingFixed ? '#4d8c5a' : '#c75f14'}
            emissiveIntensity={2.3}
            toneMapped={false}
          />
        </mesh>
        <pointLight position={[0, 1.5, 0]} color={couplingFixed ? '#7fb88c' : '#ff9c3b'} intensity={4.5} distance={10} decay={2} />
      </group>

      {/* Station Arrival Portal */}
      <group position={[0, 0.25, -19.2]}>
        <WallBrazier position={[-1.4, 1.6, 0.4]} intensity={3.2} />
        <WallBrazier position={[1.4, 1.6, 0.4]} intensity={3.2} />
        <mesh position={[0, 1.9, 0]}>
          <torusGeometry args={[1.3, 0.085, 10, 28]} />
          <meshStandardMaterial
            color={couplingFixed ? '#90b4d8' : '#3a3d45'}
            emissive={couplingFixed ? '#5e88b5' : '#181a1f'}
            emissiveIntensity={couplingFixed ? 1.8 : 0.2}
            toneMapped={false}
          />
        </mesh>
      </group>

      <Sparkles count={sparkleCount} scale={[8, 4, 42]} position={[0, 2, 0]} size={1.5} speed={0.35} color="#dfc283" />
    </group>
  );
};
