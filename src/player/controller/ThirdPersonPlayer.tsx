import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { WizardCharacterModel } from '../../characters/player/WizardCharacterModel';
import { inputManager } from '../../core/engine/InputManager';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { SPELL_CATALOG, WAND_CATALOG, useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';
import { eventBus } from '../../core/event-system/EventBus';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _aimTarget = new THREE.Vector3();
const _spellOrigin = new THREE.Vector3();
const _spellDir = new THREE.Vector3();

export const ThirdPersonPlayer: React.FC = () => {
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const { rapier, world } = useRapier();

  const customization = useGameStore((s) => s.customization);
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const spawnPosition = useGameStore((s) => s.spawnPosition);
  const currentZone = useGameStore((s) => s.currentZone);
  const settings = useGameStore((s) => s.settings);
  const isFlying = useGameStore((s) => s.isFlying);
  const aegisActiveUntil = useGameStore((s) => s.aegisActiveUntil);

  const camDistRef = useRef(settings.cameraDistance);
  const yawRef = useRef(0);
  const pitchRef = useRef(0.28);
  const playerFacingRef = useRef(Math.PI);
  const telemetryTimerRef = useRef(0);
  const lumisAuraRef = useRef<THREE.PointLight>(null);
  const lumisTimerRef = useRef(0);
  const aegisSphereRef = useRef<THREE.Mesh>(null);

  // Sync spawn position when zone changes
  useEffect(() => {
    const body = rigidBodyRef.current;
    if (body) {
      body.setTranslation({ x: spawnPosition[0], y: spawnPosition[1], z: spawnPosition[2] }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }
    worldRegistry.playerPos.set(spawnPosition[0], spawnPosition[1], spawnPosition[2]);
    yawRef.current = 0;
    pitchRef.current = 0.28;
    playerFacingRef.current = Math.PI;
  }, [currentZone, spawnPosition]);

  useEffect(() => {
    camDistRef.current = settings.cameraDistance;
  }, [settings.cameraDistance]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const body = rigidBodyRef.current;
    if (!body) return;

    const store = useGameStore.getState();
    const isBlockedByUI =
      store.activePanel !== 'none' || Boolean(store.activeDialogue) || store.screen !== 'playing';

    // Handle active cinematic camera smoothly
    if (store.cinematic?.active) {
      const cin = store.cinematic;
      _targetCamPos.set(cin.cameraPos[0], cin.cameraPos[1], cin.cameraPos[2]);
      _camLookTarget.set(cin.cameraLookAt[0], cin.cameraLookAt[1], cin.cameraLookAt[2]);
      camera.position.lerp(_targetCamPos, 1 - Math.exp(-3.5 * dt));
      camera.lookAt(_camLookTarget);
      worldRegistry.playerAnimState = 'idle';
      body.setLinvel({ x: 0, y: body.linvel().y, z: 0 }, true);
      return;
    }

    // Regenerate arcane energy passively
    store.regenMana(dt);

    // Decay Lumis spell light aura & animate Aegis Shield
    if (lumisAuraRef.current) {
      if (lumisTimerRef.current > 0) {
        lumisTimerRef.current = Math.max(0, lumisTimerRef.current - dt);
        lumisAuraRef.current.intensity = THREE.MathUtils.lerp(0, 7.5, Math.min(1, lumisTimerRef.current));
      } else {
        lumisAuraRef.current.intensity = 0;
      }
    }
    if (aegisSphereRef.current) {
      const shieldActive = store.aegisActiveUntil > performance.now() / 1000;
      aegisSphereRef.current.visible = shieldActive;
      if (shieldActive) {
        aegisSphereRef.current.rotation.y += dt * 1.4;
      }
    }

    // Consume look deltas
    const look = inputManager.consumeLookDelta();
    if (!isBlockedByUI) {
      const sens = store.settings.cameraSensitivity;
      const ySign = store.settings.invertY ? -1 : 1;
      yawRef.current -= look.x * sens;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + look.y * sens * ySign, -0.18, 1.05);
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + look.zoom, 2.6, 8.5);
    }
    worldRegistry.cameraYaw = yawRef.current;
    worldRegistry.cameraPitch = pitchRef.current;

    const pos = body.translation();
    const vel = body.linvel();
    if (pos.y < -8) {
      body.setTranslation({ x: spawnPosition[0], y: spawnPosition[1], z: spawnPosition[2] }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }
    worldRegistry.playerPos.set(pos.x, pos.y, pos.z);

    // Ground detection via Rapier downward raycast (avoids double-jump at apex)
    const ray = new rapier.Ray({ x: pos.x, y: pos.y + 0.18, z: pos.z }, { x: 0, y: -1, z: 0 });
    const groundHit = world.castRay(ray, 0.34, true, undefined, undefined, undefined, body);
    const isGrounded = Boolean(groundHit) || (pos.y <= 0.06 && Math.abs(vel.y) < 0.05);

    if (isBlockedByUI) {
      inputManager.resetMovement();
      inputManager.state.jumpQueued = false;
      inputManager.state.interactQueued = false;
      inputManager.state.castQueued = false;
      body.setLinvel({ x: 0, y: vel.y, z: 0 }, true);
      worldRegistry.playerAnimState = 'idle';
    } else {
      // Compute camera-relative movement vector
      const inp = inputManager.state;
      let moveForward = (inp.forward ? 1 : 0) - (inp.backward ? 1 : 0) - inp.joyY;
      let moveRight = (inp.right ? 1 : 0) - (inp.left ? 1 : 0) + inp.joyX;

      _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current)).normalize();
      _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current)).normalize();

      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_forward, moveForward);
      _moveDir.addScaledVector(_right, moveRight);

      const moveLen = _moveDir.length();
      if (store.isFlying) {
        // 3D Broomstick Flight Controls
        _moveDir.normalize();
        const flySpeed = inp.sprint ? 12.5 : 8.5;
        const vy = inp.forward && pitchRef.current < -0.1 ? 3.5 : inp.jumpQueued ? 4.5 : inp.crouch ? -4.2 : 0.35;
        inp.jumpQueued = false;
        body.setGravityScale(0, true);
        body.setLinvel(
          {
            x: moveLen > 0.05 ? _moveDir.x * flySpeed : vel.x * 0.86,
            y: vy,
            z: moveLen > 0.05 ? _moveDir.z * flySpeed : vel.z * 0.86,
          },
          true
        );
        if (moveLen > 0.05) {
          const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
          let diff = targetYaw - playerFacingRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerFacingRef.current += diff * Math.min(1, 10 * dt);
        }
      } else {
        body.setGravityScale(1, true);
        if (moveLen > 0.05) {
          _moveDir.normalize();
          const isSprinting = inp.sprint && !inp.crouch;
          const speed = inp.crouch ? 2.8 : isSprinting ? 7.8 : 4.7;
          body.setLinvel({ x: _moveDir.x * speed, y: vel.y, z: _moveDir.z * speed }, true);

          const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
          // Shortest angular interpolation
          let diff = targetYaw - playerFacingRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerFacingRef.current += diff * Math.min(1, 14 * dt);

          if (isGrounded) {
            audioEngine.playFootstep(isSprinting);
          }
        } else {
          body.setLinvel({ x: vel.x * 0.72, y: vel.y, z: vel.z * 0.72 }, true);
        }

        // Jump
        if (inp.jumpQueued) {
          inp.jumpQueued = false;
          if (isGrounded) {
            body.setLinvel({ x: body.linvel().x, y: 8.6, z: body.linvel().z }, true);
            audioEngine.playJump();
          }
        }
      }

      // Animation timers
      if (worldRegistry.castAnimTimer > 0) worldRegistry.castAnimTimer -= dt;
      if (worldRegistry.collectAnimTimer > 0) worldRegistry.collectAnimTimer -= dt;
      if (worldRegistry.celebrateAnimTimer > 0) worldRegistry.celebrateAnimTimer -= dt;

      if (worldRegistry.celebrateAnimTimer > 0) {
        worldRegistry.playerAnimState = 'celebrate';
      } else if (worldRegistry.castAnimTimer > 0) {
        worldRegistry.playerAnimState = 'cast';
      } else if (worldRegistry.collectAnimTimer > 0) {
        worldRegistry.playerAnimState = 'collect';
      } else if (!isGrounded && vel.y > 0.5) {
        worldRegistry.playerAnimState = 'jump';
      } else if (!isGrounded && vel.y < -0.5) {
        worldRegistry.playerAnimState = 'fall';
      } else if (inp.crouch) {
        worldRegistry.playerAnimState = 'crouch';
      } else if (moveLen > 0.08) {
        worldRegistry.playerAnimState = inp.sprint ? 'run' : 'walk';
      } else {
        worldRegistry.playerAnimState = 'idle';
      }

      // Contextual Interactable detection
      const closest = worldRegistry.findClosestInteractable(worldRegistry.playerPos);
      store.setInteractionPrompt(closest ? { id: closest.id, label: closest.label } : null);

      if (inp.interactQueued) {
        inp.interactQueued = false;
        if (closest) {
          worldRegistry.collectAnimTimer = 0.45;
          audioEngine.playUIClick();
          closest.onInteract();
        }
      }

      // Spellcasting
      if (inp.castQueued) {
        inp.castQueued = false;
        const spellId = store.selectedSpell;
        if (!store.equippedWandId) {
          store.pushToast('No Wand Equipped', 'Acquire a wand at Vespera\'s Fine Wands in Lanternwick Market.', 'info');
        } else if (store.consumeManaAndStartCooldown(spellId)) {
          worldRegistry.castAnimTimer = 0.45;
          // Face camera aim direction on cast
          playerFacingRef.current = yawRef.current + Math.PI;

          const spellDef = SPELL_CATALOG[spellId];
          const wandDef = WAND_CATALOG.find((w) => w.id === store.equippedWandId);
          const castColor = spellId === 'lumis' ? spellDef.color : wandDef?.trailColor ?? spellDef.color;

          // Aim directly toward the center screen reticle ray
          camera.getWorldDirection(_camForward);
          _aimTarget.copy(camera.position).addScaledVector(_camForward, 32);

          _spellOrigin.set(
            pos.x + _camForward.x * 0.65,
            pos.y + 1.28,
            pos.z + _camForward.z * 0.65
          );
          _spellDir.subVectors(_aimTarget, _spellOrigin).normalize();

          const origin: [number, number, number] = [_spellOrigin.x, _spellOrigin.y, _spellOrigin.z];

          if (spellId === 'lumis') {
            lumisTimerRef.current = 6.0;
          }

          audioEngine.playSpellCast(spellId);
          worldRegistry.spawnProjectile({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            spellId,
            origin,
            direction: [_spellDir.x, _spellDir.y, _spellDir.z],
            color: castColor,
            secondaryColor: spellDef.secondaryColor,
          });

          eventBus.emit('spell:cast', {
            spellId,
            origin,
            direction: [_spellDir.x, _spellDir.y, _spellDir.z],
          });
        }
      }
    }

    // Update character visual orientation
    if (visualRef.current) {
      visualRef.current.rotation.y = playerFacingRef.current;
    }
    worldRegistry.playerYaw = playerFacingRef.current;

    // Over-the-shoulder third-person camera with right-shoulder offset + Rapier collision
    const shoulderOffset = 0.65;
    const dist = camDistRef.current;
    const horizDist = Math.cos(pitchRef.current) * dist;
    const vertDist = Math.sin(pitchRef.current) * dist;

    const focusPoint = new THREE.Vector3(
      pos.x + Math.cos(yawRef.current) * shoulderOffset,
      pos.y + 1.48,
      pos.z - Math.sin(yawRef.current) * shoulderOffset
    );

    const desiredCam = new THREE.Vector3(
      focusPoint.x + Math.sin(yawRef.current) * horizDist,
      focusPoint.y + vertDist,
      focusPoint.z + Math.cos(yawRef.current) * horizDist
    );

    // Camera wall collision check
    _rayDir.subVectors(desiredCam, focusPoint);
    const desiredLen = _rayDir.length();
    if (desiredLen > 0.1) {
      _rayDir.normalize();
      const camRay = new rapier.Ray(
        { x: focusPoint.x, y: focusPoint.y, z: focusPoint.z },
        { x: _rayDir.x, y: _rayDir.y, z: _rayDir.z }
      );
      const wallHit = world.castRay(camRay, desiredLen, true, undefined, undefined, undefined, body);
      if (wallHit && wallHit.timeOfImpact < desiredLen && wallHit.timeOfImpact > 0.7) {
        const clamped = Math.max(1.2, wallHit.timeOfImpact - 0.3);
        desiredCam.copy(focusPoint).addScaledVector(_rayDir, clamped);
      }
    }

    desiredCam.y = Math.max(0.55, desiredCam.y);
    camera.position.lerp(desiredCam, 1 - Math.exp(-16 * dt));

    const lookAhead = new THREE.Vector3(
      focusPoint.x - Math.sin(yawRef.current) * 2.5,
      focusPoint.y - Math.sin(pitchRef.current) * 1.4,
      focusPoint.z - Math.cos(yawRef.current) * 2.5
    );
    camera.lookAt(lookAhead);

    // Low-frequency telemetry update for UI mini-map (~12Hz)
    telemetryTimerRef.current += dt;
    if (telemetryTimerRef.current >= 0.08) {
      telemetryTimerRef.current = 0;
      store.setPlayerTelemetry({
        x: pos.x,
        y: pos.y,
        z: pos.z,
        yaw: yawRef.current,
        state: worldRegistry.playerAnimState,
      });
    }
  });

  return (
    <RigidBody
      ref={rigidBodyRef}
      colliders={false}
      mass={1}
      type="dynamic"
      position={spawnPosition}
      enabledRotations={[false, false, false]}
      friction={0.2}
      restitution={0}
    >
      <CapsuleCollider args={[0.42, 0.34]} position={[0, 0.78, 0]} />
      <group ref={visualRef}>
        <WizardCharacterModel customization={customization} equippedWandId={equippedWandId} />
        {isFlying && (
          <group position={[0, 0.45, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 1.9, 8]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0, -0.95]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.18, 0.55, 8]} />
              <meshStandardMaterial color="#b48a28" roughness={0.85} />
            </mesh>
            <pointLight position={[0, 0, -1.1]} color="#fbbf24" intensity={2.5} distance={6} />
          </group>
        )}
        <mesh ref={aegisSphereRef} position={[0, 0.9, 0]} visible={aegisActiveUntil > 0}>
          <icosahedronGeometry args={[1.15, 1]} />
          <meshStandardMaterial
            color="#c084fc"
            emissive="#a855f7"
            emissiveIntensity={1.2}
            transparent
            opacity={0.28}
            wireframe
          />
        </mesh>
        <pointLight ref={lumisAuraRef} position={[0, 1.8, 0.4]} color="#fde047" intensity={0} distance={16} decay={1.6} />
      </group>
    </RigidBody>
  );
};
