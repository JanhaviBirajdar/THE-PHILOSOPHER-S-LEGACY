import React, { useEffect, useMemo, useRef } from 'react';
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
import { getStoneTexture } from '../materials/ProceduralTextures';
import { VolumetricBeam, WallBrazier } from '../materials/CinematicAtmosphere';

const SCULPTED_CHESSMEN: { x: number; z: number; h: number; dark: boolean }[] = [
  { x: -4.4, z: -12.4, h: 1.9, dark: true },
  { x: 0, z: -12.4, h: 2.4, dark: true },
  { x: 4.4, z: -12.4, h: 1.9, dark: true },
  { x: -4.4, z: -7.6, h: 1.8, dark: false },
  { x: 2.2, z: -7.6, h: 2.2, dark: false },
  { x: 4.4, z: -7.6, h: 1.8, dark: false },
];

export const HiddenChambersEnv: React.FC = () => {
  const quality = useGameStore((s) => s.settings.quality);
  const door1Open = useGameStore((s) => Boolean(s.storyFlags.chamber_door_open));
  const vinesCleared = useGameStore((s) => Boolean(s.storyFlags.chamber_vines_cleared));
  const logicSolved = useGameStore((s) => Boolean(s.storyFlags.chamber_logic_solved));
  const chessWon = useGameStore((s) => Boolean(s.storyFlags.chamber_chess_won));
  const keyCaught = useGameStore((s) => Boolean(s.storyFlags.chamber_key_caught));

  const stoneTex = useMemo(() => getStoneTexture(6, 12, '#34363d'), []);
  const wallTex = useMemo(() => getStoneTexture(8, 3, '#2b2d34'), []);

  const keyRef = useRef<THREE.Mesh>(null);
  const stoneRef = useRef<THREE.Mesh>(null);
  const drakeRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const unlockDoor1 = () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.chamber_door_open) {
        audioEngine.playDoorUnlock();
        s.setStoryFlag('chamber_door_open', true);
        s.completeQuestObjective('q_ch7_chambers', 'obj_chamber_door');
        s.pushToast('Runic Door Unsealed!', 'Proceed into the Shadow Vine Chamber.', 'quest');
      }
    };
    const u1 = worldRegistry.registerSpellTarget({
      id: 'chamber_door_seal',
      position: new THREE.Vector3(0, 1.8, 17),
      radius: 2.5,
      acceptedSpells: ['kinetis', 'lumis'],
      onHit: unlockDoor1,
    });
    const u2 = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if ((spellId === 'kinetis' || spellId === 'lumis') && Math.hypot(origin[0], origin[2] - 17) <= 6) {
        unlockDoor1();
      }
    });
    return () => {
      u1();
      u2();
    };
  }, []);

  useEffect(() => {
    const clearVines = () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.chamber_vines_cleared) {
        audioEngine.playChime(1.2);
        s.setStoryFlag('chamber_vines_cleared', true);
        s.completeQuestObjective('q_ch7_chambers', 'obj_chamber_vines');
        s.pushToast('Shadow Vines Recoil!', 'Lumis light withers the creeping tendrils.', 'quest');
      }
    };
    const u1 = worldRegistry.registerSpellTarget({
      id: 'chamber_shadow_vines',
      position: new THREE.Vector3(0, 1.5, 9),
      radius: 2.8,
      acceptedSpells: ['lumis'],
      onHit: clearVines,
    });
    const u2 = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if (spellId === 'lumis' && Math.hypot(origin[0], origin[2] - 9) <= 6) clearVines();
    });
    return () => {
      u1();
      u2();
    };
  }, []);

  useEffect(() => {
    const uPlaque = worldRegistry.registerInteractable({
      id: 'logic_plaque',
      label: 'Read Alchemist\'s Logic Riddle',
      position: new THREE.Vector3(-3.8, 1.0, 2),
      radius: 3.0,
      enabled: true,
      onInteract: () => {
        useGameStore.getState().pushToast(
          'Alchemical Riddle',
          '"Neither Fire that consumes nor Silver that buys—choose the Vessel of Clarity between them."',
          'info'
        );
      },
    });
    const uWrongL = worldRegistry.registerInteractable({
      id: 'logic_vessel_left',
      label: 'Touch Vessel of Flame',
      position: new THREE.Vector3(-2.5, 1.0, -0.5),
      radius: 2.2,
      enabled: !logicSolved,
      onInteract: () => {
        useGameStore.getState().damagePlayer(10);
      },
    });
    const uCorrect = worldRegistry.registerInteractable({
      id: 'logic_vessel_center',
      label: 'Touch Vessel of Clarity (Truth)',
      position: new THREE.Vector3(0, 1.0, -0.5),
      radius: 2.2,
      enabled: !logicSolved,
      onInteract: () => {
        const s = useGameStore.getState();
        audioEngine.playDoorUnlock();
        s.setStoryFlag('chamber_logic_solved', true);
        s.completeQuestObjective('q_ch7_chambers', 'obj_chamber_logic');
        s.pushToast('Logic Scale Balanced!', 'The Enchanted Chessboard lies ahead.', 'quest');
      },
    });
    const uWrongR = worldRegistry.registerInteractable({
      id: 'logic_vessel_right',
      label: 'Touch Vessel of Silver',
      position: new THREE.Vector3(2.5, 1.0, -0.5),
      radius: 2.2,
      enabled: !logicSolved,
      onInteract: () => {
        useGameStore.getState().damagePlayer(10);
      },
    });
    return () => {
      uPlaque();
      uWrongL();
      uCorrect();
      uWrongR();
    };
  }, [logicSolved]);

  useEffect(() => {
    return worldRegistry.registerInteractable({
      id: 'chamber_chess_altar',
      label: chessWon ? 'Enchanted Chess Cleared' : 'Command Chess Trial (Win to Unseal)',
      position: new THREE.Vector3(0, 1.0, -8),
      radius: 4.5,
      enabled: true,
      onInteract: () => {
        useGameStore.getState().setActivePanel('chamber_chess');
      },
    });
  }, [chessWon]);

  useEffect(() => {
    const catchKey = () => {
      const s = useGameStore.getState();
      if (!s.storyFlags.chamber_key_caught) {
        audioEngine.playDoorUnlock();
        s.setStoryFlag('chamber_key_caught', true);
        s.addItem('winged_key_emblem', 1);
        s.completeQuestObjective('q_ch7_chambers', 'obj_chamber_key');
        s.pushToast('Golden Winged Key Snared!', 'The Sanctum Mirror Door is unlocked—confront Malakor Vane!', 'quest');
        s.saveGame(false);
      }
    };

    const uTarget = worldRegistry.registerSpellTarget({
      id: 'chamber_winged_key',
      position: new THREE.Vector3(0, 3.8, -19),
      radius: 2.6,
      acceptedSpells: ['accio', 'kinetis'],
      onHit: catchKey,
    });

    const uCast = eventBus.on('spell:cast', ({ spellId, origin }) => {
      if ((spellId === 'accio' || spellId === 'kinetis') && Math.hypot(origin[0], origin[2] - -19) <= 7.5) {
        catchKey();
      }
    });

    const uInteract = worldRegistry.registerInteractable({
      id: 'chamber_winged_key_altar',
      label: keyCaught ? 'Sanctum Vault Open' : 'Cast Accio (6 + F) at the Floating Winged Key',
      position: new THREE.Vector3(0, 1.2, -19),
      radius: 3.0,
      enabled: !keyCaught,
      onInteract: () => {
        useGameStore.getState().pushToast('Winged Key High Above', 'Select Accio (6) or Kinetis (2) and cast upward at the fluttering golden key!', 'info');
      },
    });

    return () => {
      uTarget();
      uCast();
      uInteract();
    };
  }, [keyCaught]);

  const handleMalakor = useMemo(
    () => () => {
      const s = useGameStore.getState();
      s.completeQuestObjective('q_ch8_stone', 'obj_confront_malakor');
      s.startDialogue({
        npcId: 'malakor',
        currentNodeId: 'start',
        nodes: {
          start: {
            id: 'start',
            speaker: 'Malakor Vane',
            speakerTitle: 'Obsidian Alchemist',
            text: `So a first-year from Bramblewood conquered the Seven Seals! Stand aside, ${s.customization.name}—the Philosopher\'s Relic belongs to someone bold enough to rewrite mortality itself.`,
            choices: [
              { id: 'defy', label: 'Power without wisdom ruins everyone it touches. I claim the Relic!', nextNodeId: 'choice_fate' },
              { id: 'reason', label: 'Even ancient alchemy demands stewardship, Malakor. Your trial ends here.', nextNodeId: 'choice_fate' },
            ],
          },
          choice_fate: {
            id: 'choice_fate',
            speaker: 'The Mirror of Legacy',
            speakerTitle: 'Ancient Sanctum',
            text: 'As Malakor\'s shadow barrier shatters against your wandlight, the crimson Philosopher\'s Relic floats into your palms. How will you shape its legacy?',
            choices: [
              { id: 'guardian', label: 'Bind its energy to protect Astralwick forever (Guardian Ending)', nextNodeId: 'end_guardian' },
              { id: 'seeker', label: 'Preserve its wisdom in the Archive to heal the realm (Seeker Ending)', nextNodeId: 'end_seeker' },
              { id: 'destroyer', label: 'Shatter the Stone into harmless starlight dust (Breaker Ending)', nextNodeId: 'end_destroyer' },
            ],
          },
          end_guardian: { id: 'end_guardian', speaker: 'The Mirror of Legacy', text: 'Golden light surges through Astralwick...', onEnterAction: 'ending_guardian', nextNodeId: null },
          end_seeker: { id: 'end_seeker', speaker: 'The Mirror of Legacy', text: 'Radiant warmth fills the Grand Archive...', onEnterAction: 'ending_seeker', nextNodeId: null },
          end_destroyer: { id: 'end_destroyer', speaker: 'The Mirror of Legacy', text: 'The crimson crystal dissolves into a peaceful shower of stars...', onEnterAction: 'ending_destroyer', nextNodeId: null },
        },
      });
    },
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (keyRef.current && !keyCaught) {
      keyRef.current.position.x = Math.sin(t * 1.9) * 2.4;
      keyRef.current.position.y = 3.6 + Math.cos(t * 2.5) * 0.45;
      keyRef.current.rotation.y = t * 3;
    }
    if (stoneRef.current) {
      stoneRef.current.rotation.y = t * 0.9;
      stoneRef.current.position.y = 2.0 + Math.sin(t * 2.0) * 0.12;
    }
    if (drakeRef.current) {
      drakeRef.current.position.y = 1.6 + Math.sin(t * 2.4) * 0.16;
    }
  });

  const sparkleCount = quality === 'low' ? 18 : quality === 'medium' ? 42 : 80;

  return (
    <group>
      <color attach="background" args={['#07060b']} />
      <fogExp2 attach="fog" args={['#0b0910', 0.032]} />
      <ambientLight intensity={0.26} color="#8c839e" />
      <directionalLight position={[10, 26, 12]} intensity={0.95} color="#d6c5a3" castShadow={quality !== 'low'} />

      {/* Ancient Stone Corridor Floor */}
      <RigidBody type="fixed" colliders={false} friction={0.85}>
        <mesh position={[0, -0.25, -4]} receiveShadow>
          <boxGeometry args={[18, 0.5, 76]} />
          <meshStandardMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.045} roughness={0.88} />
        </mesh>
        <CuboidCollider args={[9, 0.25, 38]} position={[0, -0.25, -4]} />
      </RigidBody>

      {/* Vaulted Stone Corridor Walls & Braziers */}
      <RigidBody type="fixed">
        <mesh position={[-9.2, 3.2, -4]}>
          <boxGeometry args={[1.1, 6.4, 76]} />
          <meshStandardMaterial map={wallTex.map} bumpMap={wallTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[9.2, 3.2, -4]}>
          <boxGeometry args={[1.1, 6.4, 76]} />
          <meshStandardMaterial map={wallTex.map} bumpMap={wallTex.bumpMap} bumpScale={0.05} roughness={0.9} />
        </mesh>
        <mesh position={[0, 3.2, 33]}>
          <boxGeometry args={[19, 6.4, 1]} />
          <meshStandardMaterial map={wallTex.map} roughness={0.9} />
        </mesh>
        <mesh position={[0, 3.2, -41]}>
          <boxGeometry args={[19, 6.4, 1]} />
          <meshStandardMaterial map={wallTex.map} roughness={0.9} />
        </mesh>
      </RigidBody>

      {[24, 14, 4, -6, -16, -26].map((bz, idx) => (
        <group key={idx}>
          <WallBrazier position={[-8.2, 2.3, bz]} intensity={3.4} />
          <WallBrazier position={[8.2, 2.3, bz]} intensity={3.4} />
        </group>
      ))}

      {/* Chamber 1 Barrier: Runic Door */}
      {!door1Open && (
        <RigidBody type="fixed">
          <mesh position={[0, 2.2, 17]}>
            <boxGeometry args={[17, 4.4, 0.7]} />
            <meshStandardMaterial map={wallTex.map} bumpMap={wallTex.bumpMap} bumpScale={0.05} emissive="#5e88b5" emissiveIntensity={0.25} />
          </mesh>
        </RigidBody>
      )}

      {/* Chamber 2 Barrier: Shadow Vines */}
      {!vinesCleared && (
        <RigidBody type="fixed">
          <mesh position={[0, 1.8, 9]}>
            <boxGeometry args={[17, 3.6, 0.8]} />
            <meshStandardMaterial color="#1a1626" emissive="#4c2c73" emissiveIntensity={0.45} />
          </mesh>
        </RigidBody>
      )}

      {/* Chamber 3: Alchemist's Logic Vessels */}
      {[
        { x: -2.5, color: '#c76428' },
        { x: 0, color: '#7ea6cc' },
        { x: 2.5, color: '#adb5bd' },
      ].map((v, i) => (
        <group key={i} position={[v.x, 0, -0.5]}>
          <RigidBody type="fixed">
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.38, 0.52, 1.0, 10]} />
              <meshStandardMaterial map={wallTex.map} roughness={0.88} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 1.25, 0]}>
            <octahedronGeometry args={[0.25, 0]} />
            <meshStandardMaterial color={v.color} emissive={v.color} emissiveIntensity={1.4} />
          </mesh>
        </group>
      ))}
      {!logicSolved && (
        <RigidBody type="fixed">
          <mesh position={[0, 2.2, -3.5]}>
            <boxGeometry args={[17, 4.4, 0.6]} />
            <meshStandardMaterial map={wallTex.map} emissive="#a87c32" emissiveIntensity={0.2} />
          </mesh>
        </RigidBody>
      )}

      {/* Chamber 4: Giant Carved Stone Chessboard & Towering Chessmen */}
      <group position={[0, 0.02, -10]}>
        {Array.from({ length: 5 }, (_, r) =>
          Array.from({ length: 5 }, (__, c) => (
            <mesh key={`${r}-${c}`} position={[(c - 2) * 2.2, 0, (r - 2) * 2.2]} receiveShadow>
              <boxGeometry args={[2.1, 0.06, 2.1]} />
              <meshStandardMaterial color={(r + c) % 2 === 0 ? '#9c9689' : '#1b1d24'} roughness={0.55} />
            </mesh>
          ))
        )}
        {SCULPTED_CHESSMEN.map((p, idx) => (
          <group key={idx} position={[p.x, 0, p.z]}>
            <mesh position={[0, p.h * 0.5, 0]} castShadow>
              <cylinderGeometry args={[0.28, 0.5, p.h, 12]} />
              <meshStandardMaterial color={p.dark ? '#1e2028' : '#b8b0a0'} roughness={0.7} />
            </mesh>
            <mesh position={[0, p.h + 0.22, 0]} castShadow>
              <sphereGeometry args={[0.24, 12, 12]} />
              <meshStandardMaterial color={p.dark ? '#1e2028' : '#b8b0a0'} roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
      {!chessWon && (
        <RigidBody type="fixed">
          <mesh position={[0, 2.2, -16]}>
            <boxGeometry args={[17, 4.4, 0.6]} />
            <meshStandardMaterial map={wallTex.map} emissive="#8c2d3b" emissiveIntensity={0.25} />
          </mesh>
        </RigidBody>
      )}

      {/* Awakened Vault-Drake */}
      {chessWon && (
        <group ref={drakeRef} position={[4.5, 1.6, -11]}>
          <mesh>
            <dodecahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial map={wallTex.map} roughness={0.5} />
          </mesh>
          <pointLight color="#c9a155" intensity={2.5} distance={6} />
        </group>
      )}

      {/* Chamber 5: Winged Key */}
      {!keyCaught && (
        <group>
          <mesh ref={keyRef} position={[0, 3.6, -19]}>
            <octahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color="#e5c17b" emissive="#c99438" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
          <RigidBody type="fixed">
            <mesh position={[0, 2.2, -23.5]}>
              <boxGeometry args={[17, 4.4, 0.6]} />
              <meshStandardMaterial map={wallTex.map} emissive="#a87c32" emissiveIntensity={0.3} />
            </mesh>
          </RigidBody>
        </group>
      )}

      {/* Chapter 8 Finale: The Mirror Sanctum & Crimson Philosopher's Relic */}
      <group position={[0, 0, -32]}>
        <RigidBody type="fixed">
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[1.1, 1.4, 1.2, 16]} />
            <meshStandardMaterial map={wallTex.map} roughness={0.85} />
          </mesh>
        </RigidBody>
        <VolumetricBeam position={[0, 6.5, 0]} color="#c97a7e" height={13} radius={3.5} opacity={0.06} />
        <Float speed={1.8} floatIntensity={0.35}>
          <mesh ref={stoneRef} position={[0, 2.0, 0]}>
            <octahedronGeometry args={[0.44, 0]} />
            <meshStandardMaterial color="#b82538" emissive="#9e1427" emissiveIntensity={2.4} toneMapped={false} />
          </mesh>
        </Float>
        <pointLight position={[0, 2.5, 0]} color="#e0485c" intensity={6} distance={16} decay={2} />
      </group>

      <NpcCharacter
        id="malakor"
        name="Malakor Vane"
        title="Obsidian Alchemist"
        position={[0, 0, -29.5]}
        robeColor="#18171c"
        accentColor="#8a1c2b"
        hairColor="#111217"
        interactLabel="Confront Malakor Vane & Claim the Philosopher's Relic"
        onInteract={handleMalakor}
      />

      <CollectibleItem worldObjId="chamber_shard_1" itemId="starlight_shard" label="Starlight Shard" position={[-5.5, 1.0, 12]} color="#e5c17b" />

      <Sparkles count={sparkleCount} scale={[16, 6, 70]} position={[0, 3, -4]} size={1.5} speed={0.24} color="#c9a155" />
    </group>
  );
};
