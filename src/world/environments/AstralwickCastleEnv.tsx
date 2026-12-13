import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';
import { eventBus } from '../../core/event-system/EventBus';
import { CollectibleItem } from '../interactions/InteractiveProp';
import { NpcCharacter } from '../../characters/npcs/NpcCharacter';

const SPELL_TARGET_POS: { id: string; pos: [number, number, number] }[] = [
  { id: 'castle_target_1', pos: [15, 2.5, -10] },
  { id: 'castle_target_2', pos: [19, 3.0, -11.5] },
  { id: 'castle_target_3', pos: [23, 2.5, -10] },
];

const SKY_RINGS: { id: string; pos: [number, number, number] }[] = [
  { id: 'ring_1', pos: [7, 4.5, -20] },
  { id: 'ring_2', pos: [13, 5.8, -24] },
  { id: 'ring_3', pos: [19, 6.5, -19] },
  { id: 'ring_4', pos: [15, 5.2, -13] },
  { id: 'ring_5', pos: [8, 4.4, -15] },
];

export const AstralwickCastleEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const secretOpen = useGameStore((s) => Boolean(s.storyFlags.castle_secret_open));
  const lessonsDone = useGameStore((s) => s.quests.find((q) => q.id === 'q_ch5_lessons')?.status === 'completed');
  const isFlying = useGameStore((s) => s.isFlying);

  const [hitTargets, setHitTargets] = useState<string[]>([]);
  const [ringsPassed, setRingsPassed] = useState<string[]>([]);

  const secretDoorRef = useRef<THREE.Mesh>(null);
  const mothRef = useRef<THREE.Group>(null);
  const spriteRef = useRef<THREE.Group>(null);

  // Register Secret Library Wall (opens with Lumis near [-18, 0, -14])
  useEffect(() => {
    const openSecret = () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.castle_secret_open) {
        audioEngine.playDoorUnlock();
        s.setStoryFlag('castle_secret_open', true);
        s.completeQuestObjective('q_ch4_castle', 'obj_secret_passage');
        s.pushToast('Secret Alcove Revealed!', 'A hidden chamber opens behind the ancient bookshelf.', 'quest');
        s.saveGame(false);
      }
    };

    const unsubTarget = worldRegistry.registerSpellTarget({
      id: 'castle_secret_wall',
      position: new THREE.Vector3(-18, 1.8, -12),
      radius: 2.6,
      acceptedSpells: ['lumis'],
      onHit: openSecret,
    });

    const unsubCast = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if (spellId !== 'lumis') return;
      if (Math.hypot(origin[0] - -18, origin[2] - -12) <= 6.5) openSecret();
    });

    return () => {
      unsubTarget();
      unsubCast();
    };
  }, []);

  // Register Spellcasting Class Targets (Kinetis -> Unlocks Aegis & Accio)
  useEffect(() => {
    const unsubs = SPELL_TARGET_POS.map((t) =>
      worldRegistry.registerSpellTarget({
        id: t.id,
        position: new THREE.Vector3(...t.pos),
        radius: 1.65,
        acceptedSpells: ['kinetis'],
        onHit: () => {
          setHitTargets((prev) => {
            if (prev.includes(t.id)) return prev;
            const next = [...prev, t.id];
            const s = useGameStore.getState();
            if (next.length >= 3) {
              s.unlockSpell('aegis');
              s.unlockSpell('accio');
              s.completeQuestObjective('q_ch5_lessons', 'obj_class_spells');
              s.pushToast('Spellcasting Mastery!', 'You learned Aegis (4) and Accio (6)!', 'spell');
            } else {
              s.pushToast('Target Struck!', `${next.length}/3 Practice Orbs shattered.`, 'spell');
            }
            return next;
          });
        },
      })
    );
    return () => unsubs.forEach((u) => u());
  }, []);

  // Register Potion Cauldron Interaction
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'castle_potion_cauldron',
      label: 'Use Potion Laboratory Cauldron',
      position: new THREE.Vector3(-12, 1.0, 6),
      radius: 3.2,
      enabled: true,
      onInteract: () => {
        useGameStore.getState().setActivePanel('potion_lab');
      },
    });
  }, []);

  // Register Creatures (Lumina Moth & Pebble Sprite)
  useEffect(() => {
    const u1 = worldRegistry.registerInteractable({
      id: 'creature_lumina_moth',
      label: 'Befriend Astral Lumina Moth',
      position: new THREE.Vector3(6, 1.4, 8),
      radius: 3.0,
      enabled: true,
      onInteract: () => {
        audioEngine.playChime(1.35);
        useGameStore.getState().befriendCreature('lumina_moth');
      },
    });
    const u2 = worldRegistry.registerInteractable({
      id: 'creature_pebble_sprite',
      label: 'Feed & Befriend Cobble Pebble-Sprite',
      position: new THREE.Vector3(10, 0.9, 6),
      radius: 3.0,
      enabled: true,
      onInteract: () => {
        audioEngine.playChime(1.1);
        useGameStore.getState().befriendCreature('pebble_sprite');
      },
    });
    return () => {
      u1();
      u2();
    };
  }, []);

  // Register Broomstick Stand for Flying Lesson
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'flying_broom_stand',
      label: isFlying ? 'Dismount Astral Broom' : 'Mount Astral Broom (Flying Lesson)',
      position: new THREE.Vector3(6, 1.0, -16),
      radius: 3.4,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        const next = !s.isFlying;
        s.setFlying(next);
        s.pushToast(
          next ? 'Broom Flight Engaged!' : 'Landed Safely',
          next ? 'Use WASD + SPACE (Rise) / C (Descend) to fly through the 5 Sky Rings!' : undefined,
          'info'
        );
      },
    });
  }, [isFlying]);

  // Gate to Chapter 6: Whispering Woods (Forbidden Forest)
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'castle_forest_gate',
      label: lessonsDone ? 'Enter the Whispering Woods → Chapter VI' : 'Whispering Woods Gate (Complete Academy Classes First)',
      position: new THREE.Vector3(0, 1.5, -27.5),
      radius: 3.8,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!lessonsDone) {
          s.pushToast('Lessons Incomplete', 'Finish all 5 Academy Classes (Chapter V) before venturing into the Whispering Woods!', 'info');
          return;
        }
        s.setFlying(false);
        audioEngine.playDoorUnlock();
        s.transitionToZone('forbidden_forest', [0, 1.2, 20]);
      },
    });
  }, [lessonsDone]);

  // NPC Handlers
  const handleCorvus = useMemo(
    () => () => {
      const s = useGameStore.getState();
      s.completeQuestObjective('q_ch4_castle', 'obj_attend_ceremony');
      s.startDialogue({
        npcId: 'corvus',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Headmistress Seraphina Corvus',
            speakerTitle: 'Archmage of Astralwick',
            text: `Welcome to Astralwick Castle, ${s.customization.name}. Beneath these towers lies an ancient alchemical mystery—and you must master your five Academy studies before stepping beyond the gates.`,
            choices: [
              {
                id: 'ask_secret',
                label: 'What secret lies hidden in the Library?',
                nextNodeId: 'secret_hint',
                effect: { affinityNpc: 'corvus', affinityDelta: 1 },
              },
              {
                id: 'ready',
                label: 'I will attend my lessons and prepare.',
                nextNodeId: null,
                effect: { affinityNpc: 'corvus', affinityDelta: 1 },
              },
            ],
          },
          secret_hint: {
            id: 'secret_hint',
            speaker: 'Headmistress Seraphina Corvus',
            speakerTitle: 'Archmage of Astralwick',
            text: 'Cast Lumis before the north-west Library Alcove to unveil what shadow conceals, then seek Professors Flint, Thorne, Sterling, and the Courtyard Sky Grounds.',
            nextNodeId: null,
          },
        },
      });
    },
    []
  );

  const handleSterling = useMemo(
    () => () => {
      useGameStore.getState().startDialogue({
        npcId: 'sterling',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Professor Alistair Sterling',
            speakerTitle: 'Magical History',
            text: 'Ah, a promising scholar! Answer this riddle from our Founding Chronicle: Which alchemical virtue binds the Philosopher\'s Relic without corrupting its bearer?',
            choices: [
              {
                id: 'wrong1',
                label: 'Unchecked ambition and iron dominance.',
                nextNodeId: 'retry',
              },
              {
                id: 'correct',
                label: 'Selfless wisdom and harmonious stewardship.',
                nextNodeId: 'pass',
                effect: { completeObjective: { questId: 'q_ch5_lessons', objectiveId: 'obj_class_history' } },
              },
            ],
          },
          retry: {
            id: 'retry',
            speaker: 'Professor Alistair Sterling',
            speakerTitle: 'Magical History',
            text: 'Not quite! Power without restraint fractures the stone. Reflect and try again.',
            nextNodeId: 'start',
          },
          pass: {
            id: 'pass',
            speaker: 'Professor Alistair Sterling',
            speakerTitle: 'Magical History',
            text: 'Precisely! Remember that truth when you stand before the Sanctum Vault. History lesson complete!',
            nextNodeId: null,
          },
        },
      });
    },
    []
  );

  const handleFlint = useMemo(
    () => () => {
      useGameStore.getState().startDialogue({
        npcId: 'flint',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Professor Ignatius Flint',
            speakerTitle: 'Master of Spellcraft',
            text: 'Welcome to Spellcasting Class! Select Kinetis (press 2) and shatter all 3 floating Practice Orbs behind me to earn Aegis (Shield) and Accio (Summon)!',
            nextNodeId: null,
          },
        },
      });
    },
    []
  );

  const handleThorne = useMemo(
    () => () => {
      useGameStore.getState().startDialogue({
        npcId: 'thorne',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Professor Elowen Thorne',
            speakerTitle: 'Mistress of Potions',
            text: 'Gather Moonpetal Sprig and Sunflare Pollen from the Castle tables or Courtyard, then step up to the Cauldron to brew your Lumina Draught!',
            choices: [
              {
                id: 'open_lab',
                label: 'Open the Potion Laboratory now.',
                nextNodeId: 'lab',
              },
              {
                id: 'later',
                label: 'I will gather ingredients first.',
                nextNodeId: null,
              },
            ],
          },
          lab: {
            id: 'lab',
            speaker: 'Professor Elowen Thorne',
            text: 'Watch the flame carefully...',
            onEnterAction: 'open_potion_lab',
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

    if (secretDoorRef.current) {
      const targetY = secretOpen ? 5.2 : 2.1;
      secretDoorRef.current.position.y = THREE.MathUtils.damp(secretDoorRef.current.position.y, targetY, 4, dt);
    }
    if (mothRef.current) {
      mothRef.current.position.y = 1.6 + Math.sin(t * 3.5) * 0.25;
      mothRef.current.rotation.y = t * 1.1;
    }
    if (spriteRef.current) {
      spriteRef.current.position.y = 0.5 + Math.abs(Math.sin(t * 2.5)) * 0.15;
      spriteRef.current.rotation.y = Math.sin(t * 1.4) * 0.6;
    }

    // Check Flying Ring Collisions
    if (isFlying) {
      const pPos = worldRegistry.playerPos;
      SKY_RINGS.forEach((ring) => {
        if (ringsPassed.includes(ring.id)) return;
        const d = pPos.distanceTo(new THREE.Vector3(...ring.pos));
        if (d <= 2.3) {
          audioEngine.playChime(1.3);
          setRingsPassed((prev) => {
            if (prev.includes(ring.id)) return prev;
            const next = [...prev, ring.id];
            const s = useGameStore.getState();
            if (next.length >= SKY_RINGS.length) {
              s.completeQuestObjective('q_ch5_lessons', 'obj_class_flying');
              s.setFlying(false);
              s.pushToast('Flying Lesson Complete!', 'All 5 Sky Rings cleared!', 'quest');
            } else {
              s.pushToast('Sky Ring Cleared!', `${next.length} / ${SKY_RINGS.length} rings passed.`, 'spell');
            }
            return next;
          });
        }
      });
    }
  });

  const sparkleCount = quality === 'low' ? 30 : quality === 'medium' ? 70 : 120;

  return (
    <group>
      <color attach="background" args={['#0b0f1e']} />
      <fog attach="fog" args={['#0d1224', 28, 86]} />
      <ambientLight intensity={0.58} color="#c7d2fe" />
      <directionalLight position={[18, 28, 16]} intensity={1.35} color="#fde68a" castShadow={quality !== 'low'} />

      {/* Castle Courtyard & Hall Stone Floor */}
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[76, 76]} />
          <meshStandardMaterial color="#272c3d" roughness={0.9} />
        </mesh>
        <CuboidCollider args={[38, 0.5, 38]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Grand Hall Crimson Runner Carpet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 4]} receiveShadow>
        <planeGeometry args={[5.5, 28]} />
        <meshStandardMaterial color="#6b1d28" roughness={0.85} />
      </mesh>

      {/* Outer Castle Curtain Walls */}
      <RigidBody type="fixed">
        <mesh position={[-30, 4, 0]} receiveShadow>
          <boxGeometry args={[1.5, 8, 62]} />
          <meshStandardMaterial color="#1e2436" roughness={0.9} />
        </mesh>
        <mesh position={[30, 4, 0]} receiveShadow>
          <boxGeometry args={[1.5, 8, 62]} />
          <meshStandardMaterial color="#1e2436" roughness={0.9} />
        </mesh>
        <mesh position={[0, 4, 28]} receiveShadow>
          <boxGeometry args={[62, 8, 1.5]} />
          <meshStandardMaterial color="#1e2436" roughness={0.9} />
        </mesh>
        <mesh position={[-17, 4, -29]} receiveShadow>
          <boxGeometry args={[28, 8, 1.5]} />
          <meshStandardMaterial color="#1e2436" roughness={0.9} />
        </mesh>
        <mesh position={[17, 4, -29]} receiveShadow>
          <boxGeometry args={[28, 8, 1.5]} />
          <meshStandardMaterial color="#1e2436" roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* Grand Hall Gothic Pillars & Floating Candles */}
      {[-6, 6].map((x) =>
        [10, 2, -6].map((z, idx) => (
          <group key={`${x}_${idx}`} position={[x, 0, z]}>
            <RigidBody type="fixed">
              <mesh position={[0, 3.5, 0]} castShadow>
                <cylinderGeometry args={[0.55, 0.65, 7, 10]} />
                <meshStandardMaterial color="#334155" roughness={0.85} />
              </mesh>
            </RigidBody>
            <Float speed={1.5 + idx * 0.2} floatIntensity={0.4}>
              <mesh position={[0, 5.8, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.45, 8]} />
                <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.6} />
              </mesh>
            </Float>
            <pointLight position={[0, 5.5, 0]} color="#fbbf24" intensity={3.2} distance={13} decay={2} />
          </group>
        ))
      )}

      {/* Headmistress Seraphina Corvus (Grand Hall Dais) */}
      <NpcCharacter
        id="corvus"
        name="Headmistress Corvus"
        title="Archmage of Astralwick"
        position={[0, 0, -2.5]}
        robeColor="#312e81"
        accentColor="#fbbf24"
        hairColor="#e2e8f0"
        interactLabel="Speak with Headmistress Corvus"
        onInteract={handleCorvus}
      />

      {/* WEST WING: Library & Magical History Class + Secret Alcove */}
      <group position={[-18, 0, -4]}>
        <RigidBody type="fixed">
          <mesh position={[-5, 2.2, 0]} castShadow>
            <boxGeometry args={[1.0, 4.4, 10]} />
            <meshStandardMaterial color="#422a1d" roughness={0.8} />
          </mesh>
        </RigidBody>
        {/* Secret Sliding Bookshelf Wall */}
        <mesh ref={secretDoorRef} position={[0, 2.1, -8]} castShadow>
          <boxGeometry args={[4.5, 4.2, 0.7]} />
          <meshStandardMaterial color="#3b2618" emissive={secretOpen ? '#fbbf24' : '#000000'} emissiveIntensity={0.3} />
        </mesh>
        <pointLight position={[0, 2.5, -10.5]} color="#fbbf24" intensity={secretOpen ? 5 : 0.8} distance={10} />
      </group>

      <NpcCharacter
        id="sterling"
        name="Prof. Alistair Sterling"
        title="Magical History Class"
        position={[-16, 0, -2]}
        rotationY={Math.PI * 0.4}
        robeColor="#4c1d95"
        accentColor="#c4b5fd"
        hairColor="#cbd5e1"
        interactLabel="Attend Magical History Class"
        onInteract={handleSterling}
      />

      {/* NORTH-WEST: Potion Lab */}
      <group position={[-12, 0, 6]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.55, 0]} castShadow>
            <sphereGeometry args={[0.75, 16, 16]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 0.1, 16]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 1.8, 0]} color="#34d399" intensity={5} distance={10} />
      </group>

      <NpcCharacter
        id="thorne"
        name="Prof. Elowen Thorne"
        title="Potion-Making Class"
        position={[-14.5, 0, 7.5]}
        rotationY={Math.PI * 0.35}
        robeColor="#065f46"
        accentColor="#34d399"
        hairColor="#5b2c1d"
        interactLabel="Speak with Prof. Thorne (Potions)"
        onInteract={handleThorne}
      />

      {/* EAST WING: Spellcasting Class & Practice Orbs */}
      <NpcCharacter
        id="flint"
        name="Prof. Ignatius Flint"
        title="Spellcasting Class"
        position={[15, 0, -3]}
        rotationY={-Math.PI * 0.4}
        robeColor="#7f1d1d"
        accentColor="#fbbf24"
        hairColor="#1e293b"
        interactLabel="Attend Spellcasting Class"
        onInteract={handleFlint}
      />

      {SPELL_TARGET_POS.map((t) => {
        const hit = hitTargets.includes(t.id);
        return (
          <Float key={t.id} speed={2.2} floatIntensity={0.45}>
            <mesh position={t.pos}>
              <octahedronGeometry args={[0.48, 0]} />
              <meshStandardMaterial
                color={hit ? '#34d399' : '#38bdf8'}
                emissive={hit ? '#10b981' : '#0ea5e9'}
                emissiveIntensity={hit ? 2.5 : 1.6}
                toneMapped={false}
              />
            </mesh>
          </Float>
        );
      })}

      {/* NORTH-EAST COURTYARD: Creature Care & Broom Flying Lesson */}
      <group ref={mothRef} position={[6, 1.6, 8]}>
        <mesh>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
        <mesh position={[-0.28, 0.05, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.45, 0.04, 0.35]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0.28, 0.05, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.45, 0.04, 0.35]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={1.2} />
        </mesh>
      </group>

      <group ref={spriteRef} position={[10, 0.5, 6]}>
        <mesh castShadow>
          <dodecahedronGeometry args={[0.35, 0]} />
          <meshStandardMaterial color="#64748b" roughness={0.8} />
        </mesh>
        <mesh position={[0.1, 0.15, 0.28]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
        <mesh position={[-0.1, 0.15, 0.28]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshBasicMaterial color="#34d399" />
        </mesh>
      </group>

      {/* Broomstick Stand */}
      <group position={[6, 0, -16]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.0, 1.0, 0.4]} />
            <meshStandardMaterial color="#4a2c1d" />
          </mesh>
        </RigidBody>
        <mesh position={[0, 1.15, 0]} rotation={[0, 0, Math.PI / 6]}>
          <cylinderGeometry args={[0.04, 0.04, 1.8, 8]} />
          <meshStandardMaterial color="#7c2d12" />
        </mesh>
      </group>

      {/* 5 Sky Rings for Broom Flying Lesson */}
      {SKY_RINGS.map((r) => {
        const passed = ringsPassed.includes(r.id);
        return (
          <mesh key={r.id} position={r.pos} rotation={[0, Math.PI / 4, 0]}>
            <torusGeometry args={[1.45, 0.11, 10, 28]} />
            <meshStandardMaterial
              color={passed ? '#34d399' : '#fbbf24'}
              emissive={passed ? '#10b981' : '#f59e0b'}
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {/* Ingredients & Secret Collectibles */}
      <CollectibleItem worldObjId="castle_moonpetal" itemId="moonpetal_herb" label="Moonpetal Sprig" position={[-9.5, 0.8, 8.5]} color="#34d399" kind="herb" />
      <CollectibleItem worldObjId="castle_pollen" itemId="sunflare_pollen" label="Sunflare Pollen" position={[-10.5, 0.9, 3.2]} color="#fbbf24" />
      <CollectibleItem worldObjId="castle_dew" itemId="crystal_dew" label="Crystal Spring Dew" position={[2.5, 0.9, 10.5]} color="#38bdf8" kind="flask" />
      <CollectibleItem worldObjId="castle_ember_root" itemId="ember_root" label="Ember-Root Bark" position={[-18, 0.9, -15.5]} color="#f97316" kind="herb" />
      <CollectibleItem worldObjId="castle_shard_secret" itemId="starlight_shard" label="Starlight Shard" position={[-17, 1.0, -16.5]} />
      <CollectibleItem worldObjId="castle_shard_courtyard" itemId="starlight_shard" label="Starlight Shard" position={[14, 1.0, 12]} />

      {/* Whispering Woods Gate (North) */}
      <group position={[0, 0, -27.5]}>
        <mesh position={[0, 2.4, 0]}>
          <torusGeometry args={[1.8, 0.14, 10, 32]} />
          <meshStandardMaterial
            color={lessonsDone ? '#34d399' : '#475569'}
            emissive={lessonsDone ? '#10b981' : '#1e293b'}
            emissiveIntensity={lessonsDone ? 2.2 : 0.3}
            toneMapped={false}
          />
        </mesh>
      </group>

      <Sparkles count={sparkleCount} scale={[56, 8, 56]} position={[0, 4, 0]} size={2.4} speed={0.4} color="#fde68a" />
    </group>
  );
};
