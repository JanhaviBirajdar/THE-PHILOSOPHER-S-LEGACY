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

const CRYSTAL_POSITIONS: { id: string; pos: [number, number, number] }[] = [
  { id: 'crystal_west', pos: [-4.6, 1.8, -14.5] },
  { id: 'crystal_center', pos: [0, 2.3, -15.6] },
  { id: 'crystal_east', pos: [4.6, 1.8, -14.5] },
];

export const MagicalMarketEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const unlockedSpells = useGameStore((s) => s.unlockedSpells);
  const pedestalLit = useGameStore((s) => Boolean(s.storyFlags.pedestal_illuminated));
  const activatedCrystals = useGameStore((s) => s.activatedCrystals);
  const gateOpen = useGameStore((s) => Boolean(s.storyFlags.archive_gate_open));

  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);
  const fountainOrbRef = useRef<THREE.Mesh>(null);
  const crystalRefs = useRef<(THREE.Mesh | null)[]>([]);

  const hasSpells = unlockedSpells.includes('lumis') && unlockedSpells.includes('kinetis');

  // Register Spell Target: Shadowed Pedestal (accepts Lumis)
  useEffect(() => {
    const unsubTarget = worldRegistry.registerSpellTarget({
      id: 'shadowed_pedestal',
      position: new THREE.Vector3(0, 1.2, -11),
      radius: 2.2,
      acceptedSpells: ['lumis'],
      onHit: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.pedestal_illuminated) {
          s.setStoryFlag('pedestal_illuminated', true);
          s.completeQuestObjective('q_ch2_trial', 'obj_cast_lumis');
          s.pushToast('Pedestal Illuminated!', 'Now aim and cast Kinetis (press 2, then F) at the 3 Resonance Crystals!', 'quest');
          s.saveGame(false);
        }
      },
    });

    // Also allow proximity Lumis cast near the pedestal for smooth UX
    const unsubCast = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if (spellId !== 'lumis') return;
      const dist = Math.hypot(origin[0] - 0, origin[2] - -11);
      if (dist <= 6.5) {
        const s = useGameStore.getState();
        if (!s.storyFlags.pedestal_illuminated) {
          audioEngine.playChime(1.1);
          s.setStoryFlag('pedestal_illuminated', true);
          s.completeQuestObjective('q_ch2_trial', 'obj_cast_lumis');
          s.pushToast('Pedestal Illuminated!', 'Now aim and cast Kinetis (press 2, then F) at the 3 Resonance Crystals!', 'quest');
          s.saveGame(false);
        }
      }
    });

    return () => {
      unsubTarget();
      unsubCast();
    };
  }, []);

  // Register Spell Targets: 3 Resonance Crystals (accept Kinetis once pedestal is lit)
  useEffect(() => {
    const unsubs = CRYSTAL_POSITIONS.map((c) =>
      worldRegistry.registerSpellTarget({
        id: c.id,
        position: new THREE.Vector3(...c.pos),
        radius: 1.65,
        acceptedSpells: ['kinetis'],
        onHit: () => {
          const s = useGameStore.getState();
          if (!s.storyFlags.pedestal_illuminated) {
            s.pushToast('Dormant Crystal', 'First cast Lumis (1 + F) at the Shadowed Pedestal to awaken the circuit.', 'info');
            return;
          }
          s.activateCrystal(c.id);
        },
      })
    );
    return () => unsubs.forEach((u) => u());
  }, []);

  // Return Waygate to Bramblewood Cottage
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'market_return_gate',
      label: 'Return via Waygate → Bramblewood Cottage',
      position: new THREE.Vector3(0, 1.5, 21.5),
      radius: 3.2,
      enabled: true,
      onInteract: () => {
        audioEngine.playDoorUnlock();
        useGameStore.getState().transitionToZone('mysterious_home', [0, 1.2, -14]);
      },
    });
  }, []);

  // Open Archive Gate Portal interaction
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'archive_gate_portal',
      label: gateOpen ? 'Enter the Unsealed Archive Gate' : 'Sealed Archive Gate (Requires 3 Resonance Crystals)',
      position: new THREE.Vector3(0, 1.5, -19.5),
      radius: 3.8,
      enabled: true,
      onInteract: () => {
        const s = useGameStore.getState();
        if (!s.storyFlags.archive_gate_open) {
          s.pushToast(
            'Arcane Seal Locked',
            !s.equippedWandId
              ? 'Visit Vespera\'s Fine Wands first to claim your wand.'
              : !hasSpells
                ? 'Collect the Primer of Luminous Arts at the Tome Stall.'
                : !s.storyFlags.pedestal_illuminated
                  ? 'Cast Lumis (1 + F) on the Shadowed Pedestal ahead.'
                  : 'Strike all 3 Resonance Crystals with Kinetis (2 + F).',
            'info'
          );
          return;
        }
        worldRegistry.celebrateAnimTimer = 2.0;
        audioEngine.playDoorUnlock();
        s.completeDemo();
      },
    });
  }, [gateOpen, hasSpells]);

  // Direct shop counter interaction inside Vespera's shop
  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'wand_display_counter',
      label: equippedWandId ? 'Inspect Wand Showcase' : 'Choose Your Bound Wand',
      position: new THREE.Vector3(-6.2, 1.0, 4.0),
      radius: 3.2,
      enabled: true,
      onInteract: () => {
        useGameStore.getState().setActivePanel('wand_shop');
      },
    });
  }, [equippedWandId]);

  const handleVesperaInteract = useMemo(
    () => () => {
      const s = useGameStore.getState();
      s.startDialogue({
        npcId: 'vespera',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Master Alden Vespera',
            speakerTitle: 'Artisan Wandmaker',
            text: s.equippedWandId
              ? 'Your bound wand hums finely! Remember to pick up the Primer of Luminous Arts at the eastern Tome Stall before testing your magic at the Archive Gate.'
              : `Welcome to Lanternwick Market, ${s.customization.name}. Envoy Aurelia sent word you were coming. Every wizard\'s journey begins when a wand answers their spark.`,
            choices: [
              {
                id: 'browse',
                label: s.equippedWandId ? 'Let me inspect the other wands again.' : 'I am ready to choose my wand.',
                nextNodeId: 'open',
                effect: { affinityNpc: 'vespera', affinityDelta: 1 },
              },
              {
                id: 'lore',
                label: 'Tell me about the Sealed Archive Gate up the street.',
                nextNodeId: 'gate_lore',
              },
            ],
          },
          gate_lore: {
            id: 'gate_lore',
            speaker: 'Master Alden Vespera',
            speakerTitle: 'Artisan Wandmaker',
            text: 'An ancient Astralwick trial! Cast Lumis near the shadowed pedestal to awaken the runes, then strike all three Resonance Crystals with Kinetis to unseal the doors.',
            nextNodeId: 'open',
          },
          open: {
            id: 'open',
            speaker: 'Master Alden Vespera',
            speakerTitle: 'Artisan Wandmaker',
            text: 'Step up to the velvet tray and feel which core calls to you...',
            onEnterAction: 'open_wand_shop',
            nextNodeId: null,
          },
        },
      });
    },
    []
  );

  // Also check automatic walk-through once Archive Gate is open
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (fountainOrbRef.current) {
      fountainOrbRef.current.position.y = 2.05 + Math.sin(t * 2.2) * 0.12;
      fountainOrbRef.current.rotation.y = t * 0.8;
    }

    crystalRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.rotation.y = t * (activatedCrystals.includes(CRYSTAL_POSITIONS[idx].id) ? 2.4 : 0.7);
      mesh.position.y = CRYSTAL_POSITIONS[idx].pos[1] + Math.sin(t * 2.2 + idx) * 0.12;
    });

    if (leftDoorRef.current && rightDoorRef.current) {
      const targetOffset = gateOpen ? 2.15 : 0.92;
      leftDoorRef.current.position.x = THREE.MathUtils.damp(leftDoorRef.current.position.x, -targetOffset, 4.5, dt);
      rightDoorRef.current.position.x = THREE.MathUtils.damp(rightDoorRef.current.position.x, targetOffset, 4.5, dt);
    }
  });

  const sparkleCount = quality === 'low' ? 25 : quality === 'medium' ? 60 : 110;

  return (
    <group>
      {/* Twilight Lanternwick Atmosphere */}
      <color attach="background" args={['#11152b']} />
      <fog attach="fog" args={['#131830', 22, 62]} />
      <ambientLight intensity={0.55} color="#a5b4fc" />
      <directionalLight
        position={[-12, 24, 14]}
        intensity={1.35}
        color="#fde68a"
        castShadow={quality !== 'low'}
        shadow-mapSize-width={quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={quality === 'high' ? 2048 : 1024}
      />

      {/* Cobblestone Street Floor */}
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[46, 56]} />
          <meshStandardMaterial color="#2a2d3d" roughness={0.92} />
        </mesh>
        <CuboidCollider args={[23, 0.5, 28]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Central Gold-Trimmed Runner Road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <planeGeometry args={[7.5, 44]} />
        <meshStandardMaterial color="#3c4054" roughness={0.88} />
      </mesh>

      {/* Boundary Brick Walls */}
      <RigidBody type="fixed">
        <mesh position={[-16, 2.5, 0]} receiveShadow>
          <boxGeometry args={[1, 5, 50]} />
          <meshStandardMaterial color="#232636" roughness={0.9} />
        </mesh>
        <mesh position={[16, 2.5, 0]} receiveShadow>
          <boxGeometry args={[1, 5, 50]} />
          <meshStandardMaterial color="#232636" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.5, 24]} receiveShadow>
          <boxGeometry args={[34, 5, 1]} />
          <meshStandardMaterial color="#232636" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.5, -24]} receiveShadow>
          <boxGeometry args={[34, 5, 1]} />
          <meshStandardMaterial color="#232636" roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* Central Starlight Fountain */}
      <group position={[0, 0, 10]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.1, 2.3, 0.8, 16]} />
            <meshStandardMaterial color="#475569" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.5, 1.4, 12]} />
            <meshStandardMaterial color="#64748b" roughness={0.8} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.9, 24]} />
          <meshStandardMaterial color="#0284c7" emissive="#0ea5e9" emissiveIntensity={0.45} roughness={0.15} />
        </mesh>
        <mesh ref={fountainOrbRef} position={[0, 2.05, 0]}>
          <octahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 2.4, 0]} color="#38bdf8" intensity={4} distance={12} decay={2} />
      </group>

      {/* SHOP 1 (WEST): Vespera's Fine Wands */}
      <group position={[-10.5, 0, 4]}>
        <RigidBody type="fixed">
          {/* Back & Side Shop Walls (Open East-Facing Pavilion so player can walk inside!) */}
          <mesh position={[-2.2, 2.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 5, 7.6]} />
            <meshStandardMaterial color="#3e2a20" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.5, -3.5]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 5, 0.8]} />
            <meshStandardMaterial color="#3e2a20" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.5, 3.5]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 5, 0.8]} />
            <meshStandardMaterial color="#3e2a20" roughness={0.85} />
          </mesh>
          {/* Wand Counter */}
          <mesh position={[2.2, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 1.1, 3.2]} />
            <meshStandardMaterial color="#5c3a21" roughness={0.7} />
          </mesh>
        </RigidBody>
        {/* Shop Roof */}
        <mesh position={[0, 6.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[4.8, 2.8, 4]} />
          <meshStandardMaterial color="#312e81" roughness={0.8} />
        </mesh>
        {/* Glowing Shop Sign */}
        <mesh position={[2.6, 3.8, 0]}>
          <boxGeometry args={[0.25, 0.9, 2.8]} />
          <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.8} />
        </mesh>
        <pointLight position={[2.8, 2.8, 0]} color="#fbbf24" intensity={6} distance={14} decay={2} />
      </group>

      {/* Master Alden Vespera NPC */}
      <NpcCharacter
        id="vespera"
        name="Alden Vespera"
        title="Master Wandmaker"
        position={[-6.4, 0, 2.4]}
        rotationY={Math.PI * 0.45}
        robeColor="#3b264e"
        accentColor="#fbbf24"
        hairColor="#cbd5e1"
        interactLabel="Speak with Alden Vespera"
        onInteract={handleVesperaInteract}
      />

      {/* SHOP 2 (EAST): The Gilded Grimoire & Potion Stall */}
      <group position={[10.5, 0, 4]}>
        <RigidBody type="fixed">
          <mesh position={[2.2, 2.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 5, 7.6]} />
            <meshStandardMaterial color="#2e3440" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.5, -3.5]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 5, 0.8]} />
            <meshStandardMaterial color="#2e3440" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.5, 3.5]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 5, 0.8]} />
            <meshStandardMaterial color="#2e3440" roughness={0.85} />
          </mesh>
          {/* Tome Stall Table */}
          <mesh position={[-2.2, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 1.0, 3.4]} />
            <meshStandardMaterial color="#4a3525" roughness={0.75} />
          </mesh>
        </RigidBody>
        {/* Roof */}
        <mesh position={[0, 6.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[4.8, 2.8, 4]} />
          <meshStandardMaterial color="#065f46" roughness={0.8} />
        </mesh>
        {/* Bubbling Potion Cauldron Prop */}
        <mesh position={[-2.2, 1.2, 1.0]} castShadow>
          <sphereGeometry args={[0.35, 12, 12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh position={[-2.2, 1.5, 1.0]}>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={2} />
        </mesh>
        <pointLight position={[-2.8, 2.8, 0]} color="#34d399" intensity={5.5} distance={14} decay={2} />
      </group>

      {/* Collectible Spellbook: Primer of Luminous Arts */}
      <CollectibleItem
        worldObjId="market_spellbook"
        itemId="primer_luminous_arts"
        label="Primer of Luminous Arts (Spellbook)"
        position={[8.3, 1.35, 3.6]}
        color="#38bdf8"
        kind="book"
      />

      {/* Additional Decorative crooked shops down the avenue */}
      {[
        { pos: [-11.2, 0, -6.5] as [number, number, number], roof: '#7c2d12', glow: '#f97316' },
        { pos: [11.2, 0, -6.5] as [number, number, number], roof: '#4c1d95', glow: '#a855f7' },
      ].map((b, i) => (
        <group key={i} position={b.pos}>
          <RigidBody type="fixed">
            <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.2, 5.2, 6.4]} />
              <meshStandardMaterial color="#2c3042" roughness={0.88} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 6.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[4.4, 2.6, 4]} />
            <meshStandardMaterial color={b.roof} roughness={0.82} />
          </mesh>
          <pointLight position={[i === 0 ? 3.2 : -3.2, 2.6, 0]} color={b.glow} intensity={4} distance={12} decay={2} />
        </group>
      ))}

      {/* Street Lamp Posts */}
      {[
        [-4.8, 0, 14],
        [4.8, 0, 14],
        [-4.8, 0, -2],
        [4.8, 0, -2],
      ].map((pos, idx) => (
        <group key={idx} position={pos as [number, number, number]}>
          <RigidBody type="fixed">
            <mesh position={[0, 1.8, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.14, 3.6, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 3.75, 0]}>
            <sphereGeometry args={[0.24, 10, 10]} />
            <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.6} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 3.7, 0]} color="#fbbf24" intensity={3.5} distance={11} decay={2} />
        </group>
      ))}

      {/* Collectible Starlight Shards in Market */}
      <CollectibleItem worldObjId="market_shard_1" itemId="starlight_shard" label="Starlight Shard" position={[-6.8, 1.0, 13.5]} />
      <CollectibleItem worldObjId="market_shard_2" itemId="starlight_shard" label="Starlight Shard" position={[7.2, 1.0, -1.5]} />
      <CollectibleItem worldObjId="market_shard_3" itemId="starlight_shard" label="Starlight Shard" position={[-7.2, 1.0, -11.5]} />

      {/* FIRST SPELL CHALLENGE AREA: Shadowed Pedestal + 3 Resonance Crystals + Sealed Archive Gate */}
      <group>
        {/* Shadowed Pedestal */}
        <group position={[0, 0, -11]}>
          <RigidBody type="fixed">
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.6, 0.8, 1.1, 12]} />
              <meshStandardMaterial color="#334155" roughness={0.85} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 1.25, 0]}>
            <octahedronGeometry args={[0.35, 0]} />
            <meshStandardMaterial
              color={pedestalLit ? '#fde047' : '#4c1d95'}
              emissive={pedestalLit ? '#fbbf24' : '#3b0764'}
              emissiveIntensity={pedestalLit ? 2.8 : 0.8}
              toneMapped={false}
            />
          </mesh>
          <pointLight
            position={[0, 1.7, 0]}
            color={pedestalLit ? '#fde047' : '#7c3aed'}
            intensity={pedestalLit ? 6.5 : 2.2}
            distance={10}
            decay={2}
          />
        </group>

        {/* 3 Resonance Crystals */}
        {CRYSTAL_POSITIONS.map((c, idx) => {
          const active = activatedCrystals.includes(c.id);
          return (
            <group key={c.id}>
              {/* Stone Pillar Base */}
              <RigidBody type="fixed">
                <mesh position={[c.pos[0], 0.6, c.pos[2]]} castShadow>
                  <cylinderGeometry args={[0.38, 0.5, 1.2, 8]} />
                  <meshStandardMaterial color="#334155" roughness={0.85} />
                </mesh>
              </RigidBody>
              {/* Floating Crystal Target */}
              <mesh
                ref={(el) => {
                  crystalRefs.current[idx] = el;
                }}
                position={c.pos}
              >
                <octahedronGeometry args={[0.52, 0]} />
                <meshStandardMaterial
                  color={active ? '#38bdf8' : pedestalLit ? '#f472b6' : '#475569'}
                  emissive={active ? '#38bdf8' : pedestalLit ? '#db2777' : '#1e293b'}
                  emissiveIntensity={active ? 3.2 : pedestalLit ? 1.5 : 0.3}
                  toneMapped={false}
                />
              </mesh>
              <pointLight
                position={c.pos}
                color={active ? '#38bdf8' : '#ec4899'}
                intensity={active ? 6 : pedestalLit ? 2.5 : 0.5}
                distance={9}
                decay={2}
              />
            </group>
          );
        })}

        {/* Sealed Archive Gate */}
        <group position={[0, 0, -19.5]}>
          <RigidBody type="fixed">
            <mesh position={[-2.6, 2.7, 0]} castShadow>
              <boxGeometry args={[1.2, 5.4, 1.2]} />
              <meshStandardMaterial color="#334155" roughness={0.85} />
            </mesh>
            <mesh position={[2.6, 2.7, 0]} castShadow>
              <boxGeometry args={[1.2, 5.4, 1.2]} />
              <meshStandardMaterial color="#334155" roughness={0.85} />
            </mesh>
            <mesh position={[0, 5.5, 0]} castShadow>
              <boxGeometry args={[6.8, 1.0, 1.4]} />
              <meshStandardMaterial color="#1e293b" roughness={0.85} />
            </mesh>
          </RigidBody>

          {/* Solid Collision Barrier While Archive Gate is Sealed */}
          {!gateOpen && (
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[1.9, 2.4, 0.3]} position={[0, 2.4, 0]} />
            </RigidBody>
          )}

          {/* Animated Sliding Runic Doors */}
          <mesh ref={leftDoorRef} position={[-0.92, 2.4, 0]} castShadow>
            <boxGeometry args={[1.85, 4.8, 0.35]} />
            <meshStandardMaterial
              color="#1e293b"
              emissive={gateOpen ? '#38bdf8' : '#0f172a'}
              emissiveIntensity={gateOpen ? 0.6 : 0.1}
              roughness={0.6}
            />
          </mesh>
          <mesh ref={rightDoorRef} position={[0.92, 2.4, 0]} castShadow>
            <boxGeometry args={[1.85, 4.8, 0.35]} />
            <meshStandardMaterial
              color="#1e293b"
              emissive={gateOpen ? '#38bdf8' : '#0f172a'}
              emissiveIntensity={gateOpen ? 0.6 : 0.1}
              roughness={0.6}
            />
          </mesh>

          {/* Portal Glow Behind Gate */}
          {gateOpen && (
            <mesh position={[0, 2.4, -0.4]}>
              <planeGeometry args={[3.8, 4.6]} />
              <meshBasicMaterial color="#7dd3fc" transparent opacity={0.45} side={THREE.DoubleSide} />
            </mesh>
          )}
          <pointLight
            position={[0, 2.8, 1.2]}
            color={gateOpen ? '#38bdf8' : '#fbbf24'}
            intensity={gateOpen ? 8 : 2}
            distance={14}
            decay={2}
          />
        </group>
      </group>

      {/* Return Waygate Archway at South Entrance */}
      <group position={[0, 0, 21.5]}>
        <mesh position={[0, 2.1, 0]}>
          <torusGeometry args={[1.45, 0.1, 10, 32]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
        <mesh position={[0, 2.1, 0]}>
          <circleGeometry args={[1.38, 28]} />
          <meshBasicMaterial color="#7dd3fc" transparent opacity={0.28} side={THREE.DoubleSide} />
        </mesh>
      </group>

      <Sparkles count={sparkleCount} scale={[32, 7, 42]} position={[0, 3.5, 0]} size={2.4} speed={0.45} color="#fde68a" />
    </group>
  );
};
