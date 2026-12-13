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
import { getCobbleTexture, getStoneTexture, getWoodTexture } from '../materials/ProceduralTextures';
import { FlickeringCandle, VolumetricBeam, WallBrazier } from '../materials/CinematicAtmosphere';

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

  const cobbleTex = useMemo(() => getCobbleTexture(10, 12), []);
  const stoneTex = useMemo(() => getStoneTexture(4, 4, '#3d3c3f'), []);
  const brickTex = useMemo(() => getStoneTexture(3, 3, '#4e3531'), []);
  const woodTex = useMemo(() => getWoodTexture(2, 2, '#3a2518'), []);

  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);
  const fountainOrbRef = useRef<THREE.Mesh>(null);
  const crystalRefs = useRef<(THREE.Mesh | null)[]>([]);

  const hasSpells = unlockedSpells.includes('lumis') && unlockedSpells.includes('kinetis');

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
          s.pushToast('Pedestal Illuminated!', 'Now aim and cast Kinetis (press 2, then F) at the 3 Resonance Seals!', 'quest');
          s.saveGame(false);
        }
      },
    });

    const unsubCast = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if (spellId !== 'lumis') return;
      const dist = Math.hypot(origin[0] - 0, origin[2] - -11);
      if (dist <= 6.5) {
        const s = useGameStore.getState();
        if (!s.storyFlags.pedestal_illuminated) {
          audioEngine.playChime(1.1);
          s.setStoryFlag('pedestal_illuminated', true);
          s.completeQuestObjective('q_ch2_trial', 'obj_cast_lumis');
          s.pushToast('Pedestal Illuminated!', 'Now aim and cast Kinetis (press 2, then F) at the 3 Resonance Seals!', 'quest');
          s.saveGame(false);
        }
      }
    });

    return () => {
      unsubTarget();
      unsubCast();
    };
  }, []);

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
            s.pushToast('Dormant Seal', 'First cast Lumis (1 + F) at the Shadowed Pedestal to awaken the circuit.', 'info');
            return;
          }
          s.activateCrystal(c.id);
        },
      })
    );
    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'market_return_gate',
      label: 'Return via Waygate → Bramblewood Manor',
      position: new THREE.Vector3(0, 1.5, 21.5),
      radius: 3.2,
      enabled: true,
      onInteract: () => {
        audioEngine.playDoorUnlock();
        useGameStore.getState().transitionToZone('mysterious_home', [0, 1.2, -14]);
      },
    });
  }, []);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'archive_gate_portal',
      label: gateOpen ? 'Enter the Unsealed Gate → Board Enchanted Express' : 'Sealed Gatehouse (Requires 3 Resonance Seals)',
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
                ? 'Collect the Primer of Luminous Arts at the Tome Shop.'
                : !s.storyFlags.pedestal_illuminated
                  ? 'Cast Lumis (1 + F) on the Shadowed Pedestal ahead.'
                  : 'Strike all 3 Resonance Seals with Kinetis (2 + F).',
            'info'
          );
          return;
        }
        worldRegistry.celebrateAnimTimer = 1.6;
        audioEngine.playDoorUnlock();
        s.completeDemo();
      },
    });
  }, [gateOpen, hasSpells]);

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
              ? 'Your bound wand answers you cleanly. Collect the Primer of Luminous Arts at the Bookseller across the cobbles before testing the Archive Gatehouse.'
              : `Welcome to Lanternwick Market, ${s.customization.name}. Envoy Aurelia sent word ahead. Every mage\'s craft begins the moment the right wand chooses their hand.`,
            choices: [
              {
                id: 'browse',
                label: s.equippedWandId ? 'May I inspect your other wands?' : 'I am ready to choose my wand.',
                nextNodeId: 'open',
                effect: { affinityNpc: 'vespera', affinityDelta: 1 },
              },
              {
                id: 'lore',
                label: 'What guards the Archive Gatehouse at the end of the street?',
                nextNodeId: 'gate_lore',
              },
            ],
          },
          gate_lore: {
            id: 'gate_lore',
            speaker: 'Master Alden Vespera',
            speakerTitle: 'Artisan Wandmaker',
            text: 'An Astralwick threshold seal. Cast Lumis near the shadowed pedestal to reveal its sigils, then strike all three Resonance Seals with Kinetis to part the iron doors.',
            nextNodeId: 'open',
          },
          open: {
            id: 'open',
            speaker: 'Master Alden Vespera',
            speakerTitle: 'Artisan Wandmaker',
            text: 'Step toward the velvet counter and see which core stirs...',
            onEnterAction: 'open_wand_shop',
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

    if (fountainOrbRef.current) {
      fountainOrbRef.current.position.y = 2.0 + Math.sin(t * 1.9) * 0.1;
      fountainOrbRef.current.rotation.y = t * 0.7;
    }

    crystalRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      mesh.rotation.y = t * (activatedCrystals.includes(CRYSTAL_POSITIONS[idx].id) ? 2.0 : 0.55);
      mesh.position.y = CRYSTAL_POSITIONS[idx].pos[1] + Math.sin(t * 2.0 + idx) * 0.1;
    });

    if (leftDoorRef.current && rightDoorRef.current) {
      const targetOffset = gateOpen ? 2.15 : 0.92;
      leftDoorRef.current.position.x = THREE.MathUtils.damp(leftDoorRef.current.position.x, -targetOffset, 4.5, dt);
      rightDoorRef.current.position.x = THREE.MathUtils.damp(rightDoorRef.current.position.x, targetOffset, 4.5, dt);
    }
  });

  const sparkleCount = quality === 'low' ? 18 : quality === 'medium' ? 45 : 85;

  return (
    <group>
      {/* Victorian Foggy Twilight */}
      <color attach="background" args={['#090b12']} />
      <fogExp2 attach="fog" args={['#0e111a', 0.032]} />
      <ambientLight intensity={0.32} color="#8a96ad" />
      <directionalLight position={[-14, 26, 12]} intensity={1.15} color="#cbd8ed" castShadow={quality !== 'low'} />

      {/* Damp Victorian Cobblestone Avenue */}
      <RigidBody type="fixed" colliders={false} friction={0.8}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[46, 56]} />
          <meshStandardMaterial
            map={cobbleTex.map}
            bumpMap={cobbleTex.bumpMap}
            bumpScale={0.04}
            roughness={0.45}
            metalness={0.14}
          />
        </mesh>
        <CuboidCollider args={[23, 0.5, 28]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Raised Stone Sidewalks */}
      <mesh position={[-6.5, 0.06, 0]} receiveShadow>
        <boxGeometry args={[4.5, 0.12, 46]} />
        <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
      </mesh>
      <mesh position={[6.5, 0.06, 0]} receiveShadow>
        <boxGeometry args={[4.5, 0.12, 46]} />
        <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.03} roughness={0.85} />
      </mesh>

      {/* Boundary Brick Walls */}
      <RigidBody type="fixed">
        <mesh position={[-16, 3, 0]} receiveShadow>
          <boxGeometry args={[1, 6, 50]} />
          <meshStandardMaterial map={brickTex.map} roughness={0.9} />
        </mesh>
        <mesh position={[16, 3, 0]} receiveShadow>
          <boxGeometry args={[1, 6, 50]} />
          <meshStandardMaterial map={brickTex.map} roughness={0.9} />
        </mesh>
        <mesh position={[0, 3, 24]} receiveShadow>
          <boxGeometry args={[34, 6, 1]} />
          <meshStandardMaterial map={brickTex.map} roughness={0.9} />
        </mesh>
        <mesh position={[0, 3, -24]} receiveShadow>
          <boxGeometry args={[34, 6, 1]} />
          <meshStandardMaterial map={brickTex.map} roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* Central Stone Fountain */}
      <group position={[0, 0, 11]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.0, 2.25, 0.8, 16]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.48, 1.4, 12]} />
            <meshStandardMaterial map={stoneTex.map} roughness={0.85} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.82, 24]} />
          <meshStandardMaterial color="#1a2c38" roughness={0.12} metalness={0.35} />
        </mesh>
        <mesh ref={fountainOrbRef} position={[0, 2.0, 0]}>
          <sphereGeometry args={[0.25, 14, 14]} />
          <meshStandardMaterial color="#b9934c" emissive="#c49440" emissiveIntensity={1.5} metalness={0.5} />
        </mesh>
        <pointLight position={[0, 2.4, 0]} color="#e5b95c" intensity={2.8} distance={10} decay={2} />
      </group>

      {/* SHOP 1 (WEST): Vespera's Fine Wands — Enterable Victorian Timber Shopfront */}
      <group position={[-10.5, 0, 4]}>
        <RigidBody type="fixed">
          <mesh position={[-2.4, 3.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 6, 8.2]} />
            <meshStandardMaterial map={brickTex.map} bumpMap={brickTex.bumpMap} bumpScale={0.04} roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.0, -3.8]} castShadow receiveShadow>
            <boxGeometry args={[5.6, 6, 0.8]} />
            <meshStandardMaterial map={brickTex.map} bumpMap={brickTex.bumpMap} bumpScale={0.04} roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.0, 3.8]} castShadow receiveShadow>
            <boxGeometry args={[5.6, 6, 0.8]} />
            <meshStandardMaterial map={brickTex.map} bumpMap={brickTex.bumpMap} bumpScale={0.04} roughness={0.88} />
          </mesh>
          {/* Hardwood Wand Counter */}
          <mesh position={[2.0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 1.1, 3.4]} />
            <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.7} />
          </mesh>
        </RigidBody>
        {/* Stacked Wand Boxes Behind Counter */}
        {[-1.5, 0, 1.5].map((zOff, i) => (
          <mesh key={i} position={[-1.7, 1.8 + (i % 2) * 0.4, zOff]} castShadow>
            <boxGeometry args={[0.5, 1.6, 1.1]} />
            <meshStandardMaterial map={woodTex.map} roughness={0.8} />
          </mesh>
        ))}
        {/* Upper Story Bay & Slate Roof */}
        <mesh position={[0, 7.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[5.2, 3.4, 4]} />
          <meshStandardMaterial color="#181a21" roughness={0.85} />
        </mesh>
        {/* Hanging Wooden Shop Sign */}
        <mesh position={[2.8, 3.8, 0]}>
          <boxGeometry args={[0.16, 0.85, 2.5]} />
          <meshStandardMaterial map={woodTex.map} roughness={0.75} />
        </mesh>
        <FlickeringCandle position={[2.0, 1.32, -1.1]} lightIntensity={3.8} />
        <WallBrazier position={[2.8, 3.2, 2.2]} intensity={3.5} />
      </group>

      {/* Master Alden Vespera */}
      <NpcCharacter
        id="vespera"
        name="Alden Vespera"
        title="Master Wandmaker"
        position={[-6.4, 0, 2.4]}
        rotationY={Math.PI * 0.45}
        robeColor="#271d29"
        accentColor="#b9934c"
        hairColor="#bfc4cc"
        interactLabel="Speak with Alden Vespera"
        onInteract={handleVesperaInteract}
      />

      {/* SHOP 2 (EAST): Flourish & Potion Bookshop */}
      <group position={[10.5, 0, 4]}>
        <RigidBody type="fixed">
          <mesh position={[2.4, 3.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 6, 8.2]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.0, -3.8]} castShadow receiveShadow>
            <boxGeometry args={[5.6, 6, 0.8]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.0, 3.8]} castShadow receiveShadow>
            <boxGeometry args={[5.6, 6, 0.8]} />
            <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.88} />
          </mesh>
          <mesh position={[-2.0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 1.0, 3.4]} />
            <meshStandardMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.03} roughness={0.75} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 7.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[5.2, 3.4, 4]} />
          <meshStandardMaterial color="#181c1a" roughness={0.85} />
        </mesh>
        {/* Iron Apothecary Cauldron */}
        <mesh position={[-2.0, 1.18, 1.0]} castShadow>
          <sphereGeometry args={[0.32, 12, 12]} />
          <meshStandardMaterial color="#1d2024" metalness={0.75} roughness={0.4} />
        </mesh>
        <FlickeringCandle position={[-2.0, 1.25, -1.0]} lightIntensity={3.6} />
        <WallBrazier position={[-2.8, 3.2, -2.2]} intensity={3.5} />
      </group>

      {/* Collectible Spellbook */}
      <CollectibleItem
        worldObjId="market_spellbook"
        itemId="primer_luminous_arts"
        label="Primer of Luminous Arts (Spellbook)"
        position={[8.4, 1.35, 3.6]}
        color="#c9a155"
        kind="book"
      />

      {/* Historic Victorian Townhouses Lining the Lane */}
      {[
        { pos: [-11.4, 0, -6.5] as [number, number, number], tint: '#3d2c28' },
        { pos: [11.4, 0, -6.5] as [number, number, number], tint: '#2d3138' },
      ].map((b, i) => (
        <group key={i} position={b.pos}>
          <RigidBody type="fixed">
            <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.4, 6.4, 6.6]} />
              <meshStandardMaterial map={brickTex.map} bumpMap={brickTex.bumpMap} bumpScale={0.04} color={b.tint} roughness={0.88} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 7.8, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[4.6, 3.0, 4]} />
            <meshStandardMaterial color="#17191f" roughness={0.85} />
          </mesh>
          {/* Warm Amber Upper Windows */}
          <mesh position={[i === 0 ? 2.72 : -2.72, 3.8, 0]}>
            <boxGeometry args={[0.08, 1.4, 2.2]} />
            <meshStandardMaterial color="#ffbe66" emissive="#d97f26" emissiveIntensity={1.1} />
          </mesh>
          <WallBrazier position={[i === 0 ? 3.1 : -3.1, 2.4, 0]} intensity={3.4} />
        </group>
      ))}

      {/* Wrought-Iron Victorian Street Lamps */}
      {[
        [-4.8, 0, 14],
        [4.8, 0, 14],
        [-4.8, 0, -2],
        [4.8, 0, -2],
      ].map((pos, idx) => (
        <group key={idx} position={pos as [number, number, number]}>
          <RigidBody type="fixed">
            <mesh position={[0, 1.9, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.14, 3.8, 8]} />
              <meshStandardMaterial color="#181a1f" metalness={0.7} roughness={0.4} />
            </mesh>
          </RigidBody>
          <FlickeringCandle position={[0, 3.9, 0]} lightIntensity={3.4} />
        </group>
      ))}

      {/* Collectibles */}
      <CollectibleItem worldObjId="market_shard_1" itemId="starlight_shard" label="Starlight Shard" position={[-6.8, 1.0, 13.5]} color="#e5c17b" />
      <CollectibleItem worldObjId="market_shard_2" itemId="starlight_shard" label="Starlight Shard" position={[7.2, 1.0, -1.5]} color="#e5c17b" />
      <CollectibleItem worldObjId="market_shard_3" itemId="starlight_shard" label="Starlight Shard" position={[-7.2, 1.0, -11.5]} color="#e5c17b" />

      {/* FIRST SPELL PUZZLE: Shadowed Pedestal + 3 Resonance Seals + Gothic Archive Gatehouse */}
      <group>
        <group position={[0, 0, -11]}>
          <RigidBody type="fixed">
            <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.56, 0.78, 1.1, 12]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.9} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 1.25, 0]}>
            <octahedronGeometry args={[0.32, 0]} />
            <meshStandardMaterial
              color={pedestalLit ? '#f2c86b' : '#4a3c59'}
              emissive={pedestalLit ? '#d4942e' : '#2a1d38'}
              emissiveIntensity={pedestalLit ? 2.4 : 0.6}
              toneMapped={false}
            />
          </mesh>
          <pointLight position={[0, 1.7, 0]} color={pedestalLit ? '#ffcf70' : '#73578c'} intensity={pedestalLit ? 5.5 : 1.8} distance={10} decay={2} />
        </group>

        {CRYSTAL_POSITIONS.map((c, idx) => {
          const active = activatedCrystals.includes(c.id);
          return (
            <group key={c.id}>
              <RigidBody type="fixed">
                <mesh position={[c.pos[0], 0.6, c.pos[2]]} castShadow>
                  <cylinderGeometry args={[0.36, 0.48, 1.2, 8]} />
                  <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} roughness={0.9} />
                </mesh>
              </RigidBody>
              <mesh
                ref={(el) => {
                  crystalRefs.current[idx] = el;
                }}
                position={c.pos}
              >
                <octahedronGeometry args={[0.48, 0]} />
                <meshStandardMaterial
                  color={active ? '#90b4d8' : pedestalLit ? '#d49a4c' : '#3a3d45'}
                  emissive={active ? '#5e88b5' : pedestalLit ? '#b57428' : '#181a1f'}
                  emissiveIntensity={active ? 2.6 : pedestalLit ? 1.4 : 0.25}
                  toneMapped={false}
                />
              </mesh>
              <pointLight
                position={c.pos}
                color={active ? '#90b4d8' : '#d49a4c'}
                intensity={active ? 5 : pedestalLit ? 2.2 : 0.4}
                distance={9}
                decay={2}
              />
            </group>
          );
        })}

        {/* Gothic Archive Gatehouse */}
        <group position={[0, 0, -19.5]}>
          <RigidBody type="fixed">
            <mesh position={[-2.6, 2.8, 0]} castShadow>
              <boxGeometry args={[1.3, 5.6, 1.3]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
            </mesh>
            <mesh position={[2.6, 2.8, 0]} castShadow>
              <boxGeometry args={[1.3, 5.6, 1.3]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
            </mesh>
            <mesh position={[0, 5.7, 0]} castShadow>
              <boxGeometry args={[7.0, 1.1, 1.5]} />
              <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} roughness={0.9} />
            </mesh>
          </RigidBody>

          {!gateOpen && (
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[1.9, 2.4, 0.3]} position={[0, 2.4, 0]} />
            </RigidBody>
          )}

          <mesh ref={leftDoorRef} position={[-0.92, 2.4, 0]} castShadow>
            <boxGeometry args={[1.85, 4.8, 0.35]} />
            <meshStandardMaterial
              map={woodTex.map}
              bumpMap={woodTex.bumpMap}
              bumpScale={0.04}
              color="#2b211b"
              emissive={gateOpen ? '#4a6b8c' : '#000000'}
              emissiveIntensity={gateOpen ? 0.35 : 0}
              roughness={0.7}
            />
          </mesh>
          <mesh ref={rightDoorRef} position={[0.92, 2.4, 0]} castShadow>
            <boxGeometry args={[1.85, 4.8, 0.35]} />
            <meshStandardMaterial
              map={woodTex.map}
              bumpMap={woodTex.bumpMap}
              bumpScale={0.04}
              color="#2b211b"
              emissive={gateOpen ? '#4a6b8c' : '#000000'}
              emissiveIntensity={gateOpen ? 0.35 : 0}
              roughness={0.7}
            />
          </mesh>

          {gateOpen && (
            <mesh position={[0, 2.4, -0.4]}>
              <planeGeometry args={[3.8, 4.6]} />
              <meshBasicMaterial color="#90b4d8" transparent opacity={0.35} side={THREE.DoubleSide} />
            </mesh>
          )}
          <VolumetricBeam position={[0, 4.5, 2.5]} rotation={[0.3, 0, 0]} color="#90b4d8" height={9} radius={2.4} opacity={gateOpen ? 0.08 : 0.02} />
          <pointLight position={[0, 2.8, 1.2]} color={gateOpen ? '#90b4d8' : '#d49a4c'} intensity={gateOpen ? 6.5 : 2} distance={14} decay={2} />
        </group>
      </group>

      {/* Return Waygate Archway */}
      <group position={[0, 0, 21.5]}>
        <mesh position={[0, 2.1, 0]}>
          <torusGeometry args={[1.45, 0.09, 10, 32]} />
          <meshStandardMaterial color="#8fb4d9" emissive="#5e88b5" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      </group>

      <Sparkles count={sparkleCount} scale={[32, 7, 42]} position={[0, 3.5, 0]} size={1.6} speed={0.28} color="#dfc283" />
    </group>
  );
};
