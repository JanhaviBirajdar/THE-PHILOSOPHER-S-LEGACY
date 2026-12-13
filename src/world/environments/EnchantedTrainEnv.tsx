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

const SCENERY_ITEMS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  side: i % 2 === 0 ? -1 : 1,
  x: (i % 2 === 0 ? -1 : 1) * (13 + (i % 4) * 5),
  zStart: -45 + i * 6.5,
  isMountain: i % 3 === 0,
  scale: 1 + (i % 3) * 0.45,
}));

export const EnchantedTrainEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const couplingFixed = useGameStore((s) => Boolean(s.storyFlags.train_coupling_fixed));
  const metStudents = useGameStore((s) => {
    const m = s.storyFlags.met_mira ? 1 : 0;
    const c = s.storyFlags.met_caelum ? 1 : 0;
    return m + c;
  });

  const sceneryRefs = useRef<(THREE.Group | null)[]>([]);
  const couplingSparkRef = useRef<THREE.Mesh>(null);

  // Register Spell Target: Fractured Engine Coupling (accepts Reparo)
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
      const dist = Math.hypot(origin[0], origin[2] - -14.2);
      if (dist <= 6.0) fixCoupling();
    });

    return () => {
      unsubTarget();
      unsubCast();
    };
  }, []);

  // Arrival Door to Astralwick Castle
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'train_arrival_gate',
      label: couplingFixed ? 'Disembark → Astralwick Castle' : 'Locomotive Bulkhead (Repair Coupling First)',
      position: new THREE.Vector3(0, 1.3, -19.2),
      radius: 3.4,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.train_coupling_fixed) {
          s.pushToast(
            'Coupling Fractured',
            'Find the Repair Folio in the luggage car, then cast Reparo (3 + F) on the sparkling Engine Coupling!',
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
            text: `Hello! You must be ${s.customization.name}. Did you hear the locomotive shudder a moment ago? Someone dropped the Conductor\'s Brass Key back in the observation coach!`,
            choices: [
              {
                id: 'rumor',
                label: 'Did you hear anything strange about Astralwick Castle?',
                nextNodeId: 'rumor_reply',
                effect: { affinityNpc: 'mira', affinityDelta: 1 },
              },
              {
                id: 'thanks',
                label: 'I\'ll look for the key and help get us moving again.',
                nextNodeId: 'helpful',
                effect: { affinityNpc: 'mira', affinityDelta: 1 },
              },
            ],
          },
          rumor_reply: {
            id: 'rumor_reply',
            speaker: 'Mira Linwood',
            speakerTitle: 'First-Year Scholar',
            text: 'My older sister says Headmistress Corvus moved an ancient crimson stone into the castle vaults this term—and a hooded figure has been asking questions at Lanternwick!',
            nextNodeId: null,
          },
          helpful: {
            id: 'helpful',
            speaker: 'Mira Linwood',
            speakerTitle: 'First-Year Scholar',
            text: 'Talk to Caelum in the next carriage too—he knows a restoration charm that can mend broken clockwork!',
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
            text: 'Good timing! The steam coupling up ahead fractured in the mountain pass. Grab the Artificer\'s Repair Folio from the luggage rack—it teaches Reparo!',
            choices: [
              {
                id: 'ask_reparo',
                label: 'How do I use Reparo once I pick up the folio?',
                nextNodeId: 'tip',
                effect: { affinityNpc: 'caelum', affinityDelta: 1 },
              },
              {
                id: 'go',
                label: 'I\'m on it!',
                nextNodeId: null,
                effect: { affinityNpc: 'caelum', affinityDelta: 1 },
              },
            ],
          },
          tip: {
            id: 'tip',
            speaker: 'Caelum Voss',
            speakerTitle: 'First-Year Artificer',
            text: 'Press 3 to select Reparo, aim toward the sparking brass coupling near the front engine, and press F or click!',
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
    const speed = couplingFixed ? 26 : 10;

    sceneryRefs.current.forEach((grp) => {
      if (!grp) return;
      grp.position.z += speed * dt;
      if (grp.position.z > 55) {
        grp.position.z = -55;
      }
    });

    if (couplingSparkRef.current) {
      couplingSparkRef.current.rotation.y = t * 3;
      couplingSparkRef.current.scale.setScalar(couplingFixed ? 0.6 : 1 + Math.sin(t * 10) * 0.2);
    }
  });

  const sparkleCount = quality === 'low' ? 20 : quality === 'medium' ? 50 : 90;

  return (
    <group>
      <color attach="background" args={['#0d182e']} />
      <fog attach="fog" args={['#101d38', 22, 68]} />
      <ambientLight intensity={0.55} color="#a5b4fc" />
      <directionalLight position={[15, 22, 10]} intensity={1.3} color="#dbeafe" castShadow={quality !== 'low'} />

      {/* Scrolling Snowy Terrain Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color="#1f2d42" roughness={0.95} />
      </mesh>

      {/* Moving Mountain & Pine Scenery */}
      {SCENERY_ITEMS.map((item, idx) => (
        <group
          key={item.id}
          ref={(el) => {
            sceneryRefs.current[idx] = el;
          }}
          position={[item.x, -0.4, item.zStart]}
          scale={item.scale}
        >
          {item.isMountain ? (
            <mesh position={[0, 7, 0]}>
              <coneGeometry args={[7, 15, 5]} />
              <meshStandardMaterial color="#27364f" roughness={0.95} />
            </mesh>
          ) : (
            <group>
              <mesh position={[0, 1.5, 0]}>
                <cylinderGeometry args={[0.25, 0.35, 3, 7]} />
                <meshStandardMaterial color="#3a271c" />
              </mesh>
              <mesh position={[0, 4.0, 0]}>
                <coneGeometry args={[1.9, 4.5, 7]} />
                <meshStandardMaterial color="#18382c" />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* TRAIN FLOOR + CARRIAGE STRUCTURE (Walkable corridor x: -3.2..3.2, z: -21..20) */}
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <mesh position={[0, 0, -0.5]} receiveShadow>
          <boxGeometry args={[6.8, 0.5, 42]} />
          <meshStandardMaterial color="#4a2c1d" roughness={0.8} />
        </mesh>
        <CuboidCollider args={[3.4, 0.25, 21]} position={[0, 0, -0.5]} />
      </RigidBody>

      {/* Runner Carpet */}
      <mesh position={[0, 0.26, 0]} receiveShadow>
        <boxGeometry args={[2.2, 0.02, 40]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.85} />
      </mesh>

      {/* Carriage Side Walls (with wide open windows to see moving scenery) & Roof Beams */}
      <RigidBody type="fixed">
        {/* West Lower Wall */}
        <mesh position={[-3.3, 0.9, -0.5]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 1.3, 42]} />
          <meshStandardMaterial color="#7c1d24" roughness={0.65} />
        </mesh>
        {/* East Lower Wall */}
        <mesh position={[3.3, 0.9, -0.5]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 1.3, 42]} />
          <meshStandardMaterial color="#7c1d24" roughness={0.65} />
        </mesh>
        {/* Back End Wall */}
        <mesh position={[0, 1.8, 20.4]} castShadow>
          <boxGeometry args={[7.0, 3.6, 0.5]} />
          <meshStandardMaterial color="#5c171c" roughness={0.7} />
        </mesh>
        {/* Front Locomotive Bulkhead */}
        <mesh position={[-2.1, 1.8, -21.2]} castShadow>
          <boxGeometry args={[2.6, 3.6, 0.5]} />
          <meshStandardMaterial color="#1f2937" roughness={0.6} />
        </mesh>
        <mesh position={[2.1, 1.8, -21.2]} castShadow>
          <boxGeometry args={[2.6, 3.6, 0.5]} />
          <meshStandardMaterial color="#1f2937" roughness={0.6} />
        </mesh>
      </RigidBody>

      {/* Window Pillars & Overhead Arches */}
      {[-16, -10, -4, 2, 8, 14].map((zPos, i) => (
        <group key={i} position={[0, 0, zPos]}>
          <mesh position={[-3.3, 2.3, 0]} castShadow>
            <boxGeometry args={[0.35, 2.0, 0.55]} />
            <meshStandardMaterial color="#3b2618" roughness={0.7} />
          </mesh>
          <mesh position={[3.3, 2.3, 0]} castShadow>
            <boxGeometry args={[0.35, 2.0, 0.55]} />
            <meshStandardMaterial color="#3b2618" roughness={0.7} />
          </mesh>
          <mesh position={[0, 3.35, 0]}>
            <boxGeometry args={[6.9, 0.25, 0.55]} />
            <meshStandardMaterial color="#2a1b12" roughness={0.75} />
          </mesh>
          <pointLight position={[0, 2.9, 0]} color="#fbbf24" intensity={2.4} distance={10} decay={2} />
        </group>
      ))}

      {/* Velvet Compartment Seats */}
      {[12, 6, -1, -7].map((zPos, i) => (
        <group key={i}>
          <RigidBody type="fixed">
            <mesh position={[-2.2, 0.65, zPos]} castShadow>
              <boxGeometry args={[1.4, 0.8, 1.6]} />
              <meshStandardMaterial color="#312e81" roughness={0.85} />
            </mesh>
            <mesh position={[2.2, 0.65, zPos]} castShadow>
              <boxGeometry args={[1.4, 0.8, 1.6]} />
              <meshStandardMaterial color="#312e81" roughness={0.85} />
            </mesh>
          </RigidBody>
        </group>
      ))}

      {/* Student NPCs */}
      <NpcCharacter
        id="mira"
        name="Mira Linwood"
        title={`First-Year Scholar (${metStudents}/2 met)`}
        position={[-1.6, 0.25, 10.2]}
        rotationY={Math.PI * 0.3}
        robeColor="#1e3a5f"
        accentColor="#38bdf8"
        hairColor="#4a2e1f"
        interactLabel="Talk to Mira Linwood"
        onInteract={handleMira}
      />

      <NpcCharacter
        id="caelum"
        name="Caelum Voss"
        title="First-Year Artificer"
        position={[1.7, 0.25, 1.2]}
        rotationY={-Math.PI * 0.35}
        robeColor="#14532d"
        accentColor="#fbbf24"
        hairColor="#1d1917"
        interactLabel="Talk to Caelum Voss"
        onInteract={handleCaelum}
      />

      {/* Collectibles on Train */}
      <CollectibleItem
        worldObjId="train_conductors_key"
        itemId="conductors_key"
        label="Conductor's Brass Key"
        position={[-2.1, 1.2, 16.5]}
        color="#fbbf24"
        kind="key"
      />
      <CollectibleItem
        worldObjId="train_repair_folio"
        itemId="manual_restoration"
        label="Artificer's Repair Folio (Teaches Reparo)"
        position={[2.0, 1.35, -7.0]}
        color="#34d399"
        kind="book"
      />
      <CollectibleItem
        worldObjId="train_cipher_note"
        itemId="alchemist_cipher"
        label="Alchemist's Cipher Note"
        position={[-2.0, 1.3, -1.0]}
        color="#fde68a"
        kind="astrolabe"
      />
      <CollectibleItem
        worldObjId="train_shard_1"
        itemId="starlight_shard"
        label="Starlight Shard"
        position={[2.1, 1.2, 12.0]}
      />

      {/* Fractured Engine Coupling (Spell Target for Reparo) */}
      <group position={[0, 0.25, -14.2]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.55, 0.65, 1.0, 12]} />
            <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.35} />
          </mesh>
        </RigidBody>
        <mesh ref={couplingSparkRef} position={[0, 1.25, 0]}>
          <octahedronGeometry args={[0.35, 0]} />
          <meshStandardMaterial
            color={couplingFixed ? '#34d399' : '#f97316'}
            emissive={couplingFixed ? '#10b981' : '#ea580c'}
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
        <pointLight
          position={[0, 1.5, 0]}
          color={couplingFixed ? '#34d399' : '#fb923c'}
          intensity={5}
          distance={10}
          decay={2}
        />
      </group>

      {/* Station Arrival Portal */}
      <group position={[0, 0.25, -19.2]}>
        <mesh position={[0, 1.9, 0]}>
          <torusGeometry args={[1.3, 0.09, 10, 28]} />
          <meshStandardMaterial
            color={couplingFixed ? '#38bdf8' : '#475569'}
            emissive={couplingFixed ? '#38bdf8' : '#1e293b'}
            emissiveIntensity={couplingFixed ? 2.2 : 0.2}
            toneMapped={false}
          />
        </mesh>
      </group>

      <Sparkles count={sparkleCount} scale={[8, 4, 42]} position={[0, 2, 0]} size={2.0} speed={0.5} color="#fde68a" />
    </group>
  );
};
