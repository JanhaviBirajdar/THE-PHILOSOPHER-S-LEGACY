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
import { getClothTexture, getStoneTexture, getWoodTexture } from '../materials/ProceduralTextures';
import { FlickeringCandle, VolumetricBeam, WallBrazier } from '../materials/CinematicAtmosphere';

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

  const stoneTex = useMemo(() => getStoneTexture(8, 8, '#393b42'), []);
  const wallStoneTex = useMemo(() => getStoneTexture(4, 3, '#33353c'), []);
  const oakTex = useMemo(() => getWoodTexture(2, 3, '#382215'), []);
  const carpetTex = useMemo(() => getClothTexture('#4a1c21'), []);

  const [hitTargets, setHitTargets] = useState<string[]>([]);
  const [ringsPassed, setRingsPassed] = useState<string[]>([]);

  const secretDoorRef = useRef<THREE.Mesh>(null);
  const movingStairRef = useRef<THREE.Group>(null);
  const mothRef = useRef<THREE.Group>(null);
  const spriteRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const openSecret = () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.castle_secret_open) {
        audioEngine.playDoorUnlock();
        s.setStoryFlag('castle_secret_open', true);
        s.completeQuestObjective('q_ch4_castle', 'obj_secret_passage');
        s.pushToast('Secret Alcove Revealed!', 'The ancient bookcase parts to expose a hidden passage.', 'quest');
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
            text: `Welcome to the Great Hall of Astralwick, ${s.customization.name}. Beneath these enchanted vaults lies an ancient alchemical secret—complete your five Academy studies to prepare.`,
            choices: [
              {
                id: 'ask_secret',
                label: 'What lies concealed in the Ancient Library?',
                nextNodeId: 'secret_hint',
                effect: { affinityNpc: 'corvus', affinityDelta: 1 },
              },
              {
                id: 'ready',
                label: 'I will begin my classes immediately.',
                nextNodeId: null,
                effect: { affinityNpc: 'corvus', affinityDelta: 1 },
              },
            ],
          },
          secret_hint: {
            id: 'secret_hint',
            speaker: 'Headmistress Seraphina Corvus',
            speakerTitle: 'Archmage of Astralwick',
            text: 'Cast Lumis before the north-west Library Alcove to unveil the hidden shelf, then seek Professors Flint, Thorne, Sterling, and the Courtyard Sky Grounds.',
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
            text: 'Welcome to the Grand Library. Answer from our Founding Chronicle: Which alchemical virtue binds the Philosopher\'s Relic without corrupting its bearer?',
            choices: [
              { id: 'wrong1', label: 'Unchecked ambition and iron dominance.', nextNodeId: 'retry' },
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
            text: 'Power without restraint fractures the stone. Reflect and answer again.',
            nextNodeId: 'start',
          },
          pass: {
            id: 'pass',
            speaker: 'Professor Alistair Sterling',
            speakerTitle: 'Magical History',
            text: 'Precisely right. Keep that wisdom close when you enter the Sunken Vaults.',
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
            text: 'To arms! Select Kinetis (press 2) and shatter all 3 floating Practice Orbs behind me to master Aegis (Shield) and Accio (Summon).',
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
            text: 'Gather Moonpetal Sprig and Sunflare Pollen from the Courtyard or shelves, then approach the iron cauldron to distill a Lumina Draught.',
            choices: [
              { id: 'open_lab', label: 'Step up to the Cauldron now.', nextNodeId: 'lab' },
              { id: 'later', label: 'I will gather ingredients first.', nextNodeId: null },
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
    if (movingStairRef.current) {
      movingStairRef.current.rotation.y = Math.sin(t * 0.25) * 0.28;
    }
    if (mothRef.current) {
      mothRef.current.position.y = 1.6 + Math.sin(t * 3.2) * 0.22;
      mothRef.current.rotation.y = t * 1.0;
    }
    if (spriteRef.current) {
      spriteRef.current.position.y = 0.5 + Math.abs(Math.sin(t * 2.3)) * 0.12;
      spriteRef.current.rotation.y = Math.sin(t * 1.2) * 0.5;
    }

    if (isFlying) {
      const pPos = worldRegistry.playerPos;
      SKY_RINGS.forEach((ring) => {
        if (ringsPassed.includes(ring.id)) return;
        if (pPos.distanceTo(new THREE.Vector3(...ring.pos)) <= 2.3) {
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

  const sparkleCount = quality === 'low' ? 22 : quality === 'medium' ? 52 : 95;

  return (
    <group>
      {/* Enchanted Night-Sky Castle Atmosphere */}
      <color attach="background" args={['#08090f']} />
      <fogExp2 attach="fog" args={['#0c0d16', 0.022]} />
      <ambientLight intensity={0.3} color="#8b9ab5" />
      <directionalLight position={[20, 32, 16]} intensity={1.1} color="#c5d4ed" castShadow={quality !== 'low'} />

      {/* Flagstone Castle Courtyard & Great Hall Floor */}
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[76, 76]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.75} />
        </mesh>
        <CuboidCollider args={[38, 0.5, 38]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Great Hall Crimson Tapestry Runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 6]} receiveShadow>
        <planeGeometry args={[4.4, 28]} />
        <meshStandardMaterial map={carpetTex.map} bumpMap={carpetTex.bumpMap} bumpScale={0.02} roughness={0.92} />
      </mesh>

      {/* Great Hall Long Oak Banquet Tables with Goblets & Floating Candles */}
      {[-4.2, 4.2].map((tx, ti) => (
        <group key={ti} position={[tx, 0, 6]}>
          <RigidBody type="fixed">
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.35, 0.9, 13]} />
              <meshStandardMaterial map={oakTex.map} bumpMap={oakTex.bumpMap} bumpScale={0.03} roughness={0.75} />
            </mesh>
          </RigidBody>
          {[-4.5, -1.5, 1.5, 4.5].map((cz, ci) => (
            <group key={ci}>
              {/* Brass Goblet on Table */}
              <mesh position={[0.25, 1.0, cz]}>
                <cylinderGeometry args={[0.08, 0.05, 0.18, 10]} />
                <meshStandardMaterial color="#b9934c" metalness={0.8} roughness={0.3} />
              </mesh>
              {/* Floating Wax Candle Overhead */}
              <FlickeringCandle position={[0, 4.2 + (ci % 2) * 0.45, cz]} withLight={ci % 2 === 0} lightIntensity={2.6} />
            </group>
          ))}
        </group>
      ))}

      {/* Monumental Gothic Curtain Walls & 4 Corner Castle Towers */}
      <RigidBody type="fixed">
        <mesh position={[-30, 5, 0]} receiveShadow>
          <boxGeometry args={[1.6, 10, 62]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[30, 5, 0]} receiveShadow>
          <boxGeometry args={[1.6, 10, 62]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[0, 5, 28]} receiveShadow>
          <boxGeometry args={[62, 10, 1.6]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[-17, 5, -29]} receiveShadow>
          <boxGeometry args={[28, 10, 1.6]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[17, 5, -29]} receiveShadow>
          <boxGeometry args={[28, 10, 1.6]} />
          <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* Four Corner Gothic Spires (Impressive from Ground & Aerial Flight) */}
      {[
        [-29, 27],
        [29, 27],
        [-29, -28],
        [29, -28],
      ].map(([tx, tz], i) => (
        <group key={i} position={[tx, 0, tz]}>
          <mesh position={[0, 9, 0]} castShadow>
            <cylinderGeometry args={[3.2, 3.6, 18, 14]} />
            <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
          </mesh>
          <mesh position={[0, 21.5, 0]}>
            <coneGeometry args={[3.8, 7.2, 14]} />
            <meshStandardMaterial color="#161820" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Great Hall Gothic Stone Columns & Volumetric Window Shafts */}
      {[-7.5, 7.5].map((x, xi) =>
        [12, 4, -4].map((z, zi) => (
          <group key={`${x}_${zi}`} position={[x, 0, z]}>
            <RigidBody type="fixed">
              <mesh position={[0, 4.5, 0]} castShadow>
                <cylinderGeometry args={[0.55, 0.68, 9, 12]} />
                <meshStandardMaterial map={wallStoneTex.map} bumpMap={wallStoneTex.bumpMap} bumpScale={0.04} roughness={0.88} />
              </mesh>
            </RigidBody>
            <WallBrazier position={[xi === 0 ? 0.72 : -0.72, 2.4, 0]} intensity={3.4} />
            {zi === 1 && (
              <VolumetricBeam
                position={[xi === 0 ? -1.5 : 1.5, 5.5, 0]}
                rotation={[0, 0, xi === 0 ? -0.45 : 0.45]}
                color="#b8cbe8"
                height={12}
                radius={2.8}
                opacity={0.05}
              />
            )}
          </group>
        ))
      )}

      {/* Moving Enchanted Staircase / Gallery Bridge Overhead */}
      <group ref={movingStairRef} position={[0, 5.2, -16]}>
        <mesh castShadow>
          <boxGeometry args={[8.5, 0.45, 2.2]} />
          <meshStandardMaterial map={wallStoneTex.map} roughness={0.85} />
        </mesh>
      </group>

      {/* Headmistress Seraphina Corvus */}
      <NpcCharacter
        id="corvus"
        name="Headmistress Corvus"
        title="Archmage of Astralwick"
        position={[0, 0, -2.5]}
        robeColor="#241e33"
        accentColor="#b9934c"
        hairColor="#d8d6cf"
        interactLabel="Speak with Headmistress Corvus"
        onInteract={handleCorvus}
      />

      {/* WEST WING: Ancient Gothic Library (Tall Bookshelves, Ladder, Reading Desks & Secret Wall) */}
      <group position={[-18, 0, -4]}>
        <RigidBody type="fixed">
          {[-4, 0, 4].map((zOff, i) => (
            <mesh key={i} position={[-6.5, 3.0, zOff]} castShadow>
              <boxGeometry args={[1.1, 6.0, 3.2]} />
              <meshStandardMaterial map={oakTex.map} bumpMap={oakTex.bumpMap} bumpScale={0.03} roughness={0.8} />
            </mesh>
          ))}
          {/* Library Reading Table */}
          <mesh position={[-2.2, 0.48, 2.5]} castShadow>
            <boxGeometry args={[2.2, 0.96, 1.3]} />
            <meshStandardMaterial map={oakTex.map} roughness={0.75} />
          </mesh>
        </RigidBody>
        {/* Rolling Wooden Ladder */}
        <mesh position={[-5.7, 2.6, 0]} rotation={[0, 0, 0.14]}>
          <boxGeometry args={[0.15, 5.2, 0.7]} />
          <meshStandardMaterial map={oakTex.map} roughness={0.75} />
        </mesh>
        <FlickeringCandle position={[-2.2, 1.15, 2.5]} lightIntensity={3.2} />

        {/* Secret Sliding Bookshelf Wall */}
        <mesh ref={secretDoorRef} position={[0, 2.1, -8]} castShadow>
          <boxGeometry args={[4.5, 4.2, 0.7]} />
          <meshStandardMaterial map={oakTex.map} bumpMap={oakTex.bumpMap} bumpScale={0.04} emissive={secretOpen ? '#b9934c' : '#000000'} emissiveIntensity={0.2} />
        </mesh>
        <pointLight position={[0, 2.5, -10.5]} color="#ffcf70" intensity={secretOpen ? 4.5 : 0.6} distance={10} />
      </group>

      <NpcCharacter
        id="sterling"
        name="Prof. Alistair Sterling"
        title="Magical History Class"
        position={[-16, 0, -2]}
        rotationY={Math.PI * 0.4}
        robeColor="#2c1f35"
        accentColor="#b9934c"
        hairColor="#c4c2bd"
        interactLabel="Attend Magical History Class"
        onInteract={handleSterling}
      />

      {/* NORTH-WEST: Potion Laboratory */}
      <group position={[-12, 0, 6]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.55, 0]} castShadow>
            <sphereGeometry args={[0.75, 16, 16]} />
            <meshStandardMaterial color="#181a1f" metalness={0.78} roughness={0.38} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 0.1, 16]} />
          <meshStandardMaterial color="#679b73" emissive="#407a4d" emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 1.8, 0]} color="#7fb88c" intensity={4} distance={10} />
      </group>

      <NpcCharacter
        id="thorne"
        name="Prof. Elowen Thorne"
        title="Potion-Making Class"
        position={[-14.5, 0, 7.5]}
        rotationY={Math.PI * 0.35}
        robeColor="#1b2b22"
        accentColor="#b9934c"
        hairColor="#4a2819"
        interactLabel="Speak with Prof. Thorne (Potions)"
        onInteract={handleThorne}
      />

      {/* EAST WING: Spellcasting Class */}
      <NpcCharacter
        id="flint"
        name="Prof. Ignatius Flint"
        title="Spellcasting Class"
        position={[15, 0, -3]}
        rotationY={-Math.PI * 0.4}
        robeColor="#451a1d"
        accentColor="#b9934c"
        hairColor="#1f2024"
        interactLabel="Attend Spellcasting Class"
        onInteract={handleFlint}
      />

      {SPELL_TARGET_POS.map((t) => {
        const hit = hitTargets.includes(t.id);
        return (
          <Float key={t.id} speed={2.0} floatIntensity={0.4}>
            <mesh position={t.pos}>
              <octahedronGeometry args={[0.45, 0]} />
              <meshStandardMaterial
                color={hit ? '#7fb88c' : '#8cb3d9'}
                emissive={hit ? '#4d8c5a' : '#527ba3'}
                emissiveIntensity={hit ? 2.2 : 1.5}
                toneMapped={false}
              />
            </mesh>
          </Float>
        );
      })}

      {/* COURTYARD: Creature Care & Broom Flying Grounds */}
      <group ref={mothRef} position={[6, 1.6, 8]}>
        <mesh>
          <sphereGeometry args={[0.16, 10, 10]} />
          <meshStandardMaterial color="#e5c17b" emissive="#c99438" emissiveIntensity={1.9} toneMapped={false} />
        </mesh>
        <mesh position={[-0.26, 0.05, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.4, 0.03, 0.32]} />
          <meshStandardMaterial color="#90b4d8" emissive="#5e88b5" emissiveIntensity={1.0} />
        </mesh>
        <mesh position={[0.26, 0.05, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.4, 0.03, 0.32]} />
          <meshStandardMaterial color="#90b4d8" emissive="#5e88b5" emissiveIntensity={1.0} />
        </mesh>
      </group>

      <group ref={spriteRef} position={[10, 0.5, 6]}>
        <mesh castShadow>
          <dodecahedronGeometry args={[0.35, 0]} />
          <meshStandardMaterial map={wallStoneTex.map} roughness={0.85} />
        </mesh>
        <mesh position={[0.1, 0.14, 0.28]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#7fb88c" />
        </mesh>
        <mesh position={[-0.1, 0.14, 0.28]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#7fb88c" />
        </mesh>
      </group>

      {/* Broomstick Stand */}
      <group position={[6, 0, -16]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.0, 1.0, 0.4]} />
            <meshStandardMaterial map={oakTex.map} roughness={0.75} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 1.15, 0]} rotation={[0, 0, Math.PI / 6]}>
          <cylinderGeometry args={[0.04, 0.04, 1.8, 8]} />
          <meshStandardMaterial color="#4a2815" />
        </mesh>
      </group>

      {/* 5 Golden Brass Sky Rings */}
      {SKY_RINGS.map((r) => {
        const passed = ringsPassed.includes(r.id);
        return (
          <mesh key={r.id} position={r.pos} rotation={[0, Math.PI / 4, 0]}>
            <torusGeometry args={[1.45, 0.1, 10, 28]} />
            <meshStandardMaterial
              color={passed ? '#7fb88c' : '#c9a155'}
              emissive={passed ? '#4d8c5a' : '#a87c32'}
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {/* Ingredients & Collectibles */}
      <CollectibleItem worldObjId="castle_moonpetal" itemId="moonpetal_herb" label="Moonpetal Sprig" position={[-9.5, 0.8, 8.5]} color="#7fb88c" kind="herb" />
      <CollectibleItem worldObjId="castle_pollen" itemId="sunflare_pollen" label="Sunflare Pollen" position={[-10.5, 0.9, 3.2]} color="#e5c17b" />
      <CollectibleItem worldObjId="castle_dew" itemId="crystal_dew" label="Crystal Spring Dew" position={[2.5, 0.9, 10.5]} color="#8cb3d9" kind="flask" />
      <CollectibleItem worldObjId="castle_ember_root" itemId="ember_root" label="Ember-Root Bark" position={[-18, 0.9, -15.5]} color="#d4884c" kind="herb" />
      <CollectibleItem worldObjId="castle_shard_secret" itemId="starlight_shard" label="Starlight Shard" position={[-17, 1.0, -16.5]} color="#e5c17b" />
      <CollectibleItem worldObjId="castle_shard_courtyard" itemId="starlight_shard" label="Starlight Shard" position={[14, 1.0, 12]} color="#e5c17b" />

      {/* North Forest Gate */}
      <group position={[0, 0, -27.5]}>
        <WallBrazier position={[-2.2, 2.0, 0.5]} intensity={3.5} />
        <WallBrazier position={[2.2, 2.0, 0.5]} intensity={3.5} />
        <mesh position={[0, 2.4, 0]}>
          <torusGeometry args={[1.8, 0.12, 10, 32]} />
          <meshStandardMaterial
            color={lessonsDone ? '#7fb88c' : '#3a3d45'}
            emissive={lessonsDone ? '#4d8c5a' : '#181a1f'}
            emissiveIntensity={lessonsDone ? 1.8 : 0.25}
            toneMapped={false}
          />
        </mesh>
      </group>

      <Sparkles count={sparkleCount} scale={[56, 8, 56]} position={[0, 4, 0]} size={1.6} speed={0.25} color="#dfc283" />
    </group>
  );
};
