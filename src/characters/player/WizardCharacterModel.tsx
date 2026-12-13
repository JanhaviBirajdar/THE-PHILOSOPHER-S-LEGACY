import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayerCustomization } from '../../core/game-state/types';
import { WAND_CATALOG } from '../../core/game-state/useGameStore';
import { worldRegistry } from '../../core/engine/WorldRegistry';

interface WizardCharacterModelProps {
  customization: PlayerCustomization;
  equippedWandId: string | null;
  previewMode?: boolean;
  animOverride?: string;
}

export const WizardCharacterModel: React.FC<WizardCharacterModelProps> = ({
  customization,
  equippedWandId,
  previewMode = false,
  animOverride,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const cloakRef = useRef<THREE.Mesh>(null);
  const wandTipRef = useRef<THREE.Mesh>(null);

  const wandDef = equippedWandId ? WAND_CATALOG.find((w) => w.id === equippedWandId) : null;
  const wandColor = wandDef?.color ?? '#8b6a4f';
  const trailColor = wandDef?.trailColor ?? '#fbbf24';

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (previewMode && rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.45) * 0.4;
    }

    const anim = animOverride ?? (previewMode ? 'idle' : worldRegistry.playerAnimState);

    let speed = 0;
    let strideAmp = 0;
    let armSwing = 0;
    let bodyBob = 0;
    let torsoTilt = 0;

    if (anim === 'walk') {
      speed = 7.5;
      strideAmp = 0.52;
      armSwing = 0.45;
      bodyBob = Math.abs(Math.sin(t * speed)) * 0.045;
      torsoTilt = 0.08;
    } else if (anim === 'run') {
      speed = 12.5;
      strideAmp = 0.85;
      armSwing = 0.78;
      bodyBob = Math.abs(Math.sin(t * speed)) * 0.085;
      torsoTilt = 0.2;
    } else if (anim === 'crouch') {
      bodyBob = -0.22;
      torsoTilt = 0.25;
    } else {
      bodyBob = Math.sin(t * 2.1) * 0.015;
    }

    const legPhase = Math.sin(t * speed);

    if (torsoRef.current) {
      torsoRef.current.position.y = THREE.MathUtils.damp(torsoRef.current.position.y, 0.88 + bodyBob, 12, dt);
      torsoRef.current.rotation.x = THREE.MathUtils.damp(torsoRef.current.rotation.x, torsoTilt, 10, dt);
    }

    if (headRef.current) {
      const headBob = anim === 'celebrate' ? Math.sin(t * 6) * 0.12 : Math.sin(t * 1.4) * 0.03;
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, headBob, 8, dt);
      headRef.current.rotation.x = THREE.MathUtils.damp(
        headRef.current.rotation.x,
        anim === 'crouch' ? -0.15 : 0,
        8,
        dt
      );
    }

    if (leftLegRef.current && rightLegRef.current) {
      let targetL = 0;
      let targetR = 0;
      if (anim === 'jump' || anim === 'fall') {
        targetL = 0.45;
        targetR = -0.35;
      } else if (anim === 'crouch') {
        targetL = -0.45;
        targetR = -0.45;
      } else if (strideAmp > 0) {
        targetL = legPhase * strideAmp;
        targetR = -legPhase * strideAmp;
      }
      leftLegRef.current.rotation.x = THREE.MathUtils.damp(leftLegRef.current.rotation.x, targetL, 12, dt);
      rightLegRef.current.rotation.x = THREE.MathUtils.damp(rightLegRef.current.rotation.x, targetR, 12, dt);
    }

    if (leftArmRef.current && rightArmRef.current) {
      let targetLArmX = -legPhase * armSwing;
      let targetRArmX = legPhase * armSwing;
      let targetRArmZ = -0.12;
      let targetLArmZ = 0.12;

      if (anim === 'cast') {
        targetRArmX = -1.45;
        targetRArmZ = -0.05;
        targetLArmX = -0.3;
      } else if (anim === 'collect') {
        targetRArmX = -0.95;
        targetLArmX = -0.7;
      } else if (anim === 'celebrate') {
        targetRArmX = -2.3 + Math.sin(t * 8) * 0.25;
        targetLArmX = -2.2 - Math.sin(t * 8) * 0.25;
        targetRArmZ = -0.35;
        targetLArmZ = 0.35;
      } else if (anim === 'jump' || anim === 'fall') {
        targetRArmX = -0.8;
        targetLArmX = -0.8;
        targetRArmZ = -0.38;
        targetLArmZ = 0.38;
      } else if (equippedWandId && anim === 'idle') {
        targetRArmX = -0.22 + Math.sin(t * 2) * 0.04;
      }

      leftArmRef.current.rotation.x = THREE.MathUtils.damp(leftArmRef.current.rotation.x, targetLArmX, 12, dt);
      leftArmRef.current.rotation.z = THREE.MathUtils.damp(leftArmRef.current.rotation.z, targetLArmZ, 12, dt);
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, targetRArmX, 14, dt);
      rightArmRef.current.rotation.z = THREE.MathUtils.damp(rightArmRef.current.rotation.z, targetRArmZ, 12, dt);
    }

    if (cloakRef.current) {
      const flutter =
        anim === 'run'
          ? 0.42 + Math.sin(t * 14) * 0.08
          : anim === 'walk'
            ? 0.2 + Math.sin(t * 8) * 0.05
            : anim === 'jump' || anim === 'fall'
              ? 0.5
              : 0.06 + Math.sin(t * 2.2) * 0.025;
      cloakRef.current.rotation.x = THREE.MathUtils.damp(cloakRef.current.rotation.x, flutter, 8, dt);
    }

    if (wandTipRef.current) {
      const pulse = anim === 'cast' ? 1.8 : 0.9 + Math.sin(t * 4) * 0.2;
      wandTipRef.current.scale.setScalar(pulse);
    }
  });

  const tunicColor =
    customization.outfitStyle === 'scholar'
      ? '#1f2937'
      : customization.outfitStyle === 'traveler'
        ? '#3f332c'
        : '#233b37';

  const shirtAccent =
    customization.outfitStyle === 'scholar'
      ? '#e2e8f0'
      : customization.outfitStyle === 'traveler'
        ? '#d6c3a5'
        : '#cbd5e1';

  return (
    <group ref={rootRef}>
      {/* Torso & Upper Body */}
      <group ref={torsoRef} position={[0, 0.88, 0]}>
        {/* Main Tunic / Robe Chest */}
        <mesh castShadow receiveShadow position={[0, 0.12, 0]}>
          <capsuleGeometry args={[0.19, 0.3, 8, 16]} />
          <meshStandardMaterial color={tunicColor} roughness={0.75} />
        </mesh>

        {/* Shirt Collar / V-Front */}
        <mesh position={[0, 0.24, 0.14]} castShadow>
          <boxGeometry args={[0.16, 0.18, 0.06]} />
          <meshStandardMaterial color={shirtAccent} roughness={0.6} />
        </mesh>

        {/* Belt / Brass Buckle */}
        <mesh position={[0, -0.02, 0]} castShadow>
          <cylinderGeometry args={[0.205, 0.21, 0.06, 16]} />
          <meshStandardMaterial color="#3a2618" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.02, 0.2]}>
          <boxGeometry args={[0.07, 0.055, 0.03]} />
          <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* Flowing Cloak */}
        <mesh ref={cloakRef} position={[0, 0.34, -0.14]} castShadow>
          <coneGeometry args={[0.32, 0.92, 14, 1, true, Math.PI * 0.65, Math.PI * 0.7]} />
          <meshStandardMaterial color={customization.cloakColor} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        {/* Cloak Shoulders */}
        <mesh position={[0, 0.33, -0.02]} castShadow>
          <cylinderGeometry args={[0.22, 0.25, 0.1, 14]} />
          <meshStandardMaterial color={customization.cloakColor} roughness={0.75} />
        </mesh>

        {/* Scarf Accessory */}
        {customization.accessory === 'scarf' && (
          <group position={[0, 0.36, 0.02]}>
            <mesh castShadow>
              <torusGeometry args={[0.15, 0.045, 8, 20]} />
              <meshStandardMaterial color="#b45309" roughness={0.85} />
            </mesh>
            <mesh position={[0.08, -0.16, 0.16]} rotation={[0.1, 0, -0.15]} castShadow>
              <boxGeometry args={[0.08, 0.28, 0.03]} />
              <meshStandardMaterial color="#d97706" roughness={0.85} />
            </mesh>
          </group>
        )}

        {/* Satchel Accessory */}
        {customization.accessory === 'satchel' && (
          <group position={[-0.22, 0.02, 0.04]}>
            <mesh castShadow>
              <boxGeometry args={[0.08, 0.2, 0.22]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.7} />
            </mesh>
            <mesh position={[0.22, 0.18, 0]} rotation={[0, 0, 0.65]}>
              <boxGeometry args={[0.035, 0.56, 0.03]} />
              <meshStandardMaterial color="#422815" roughness={0.75} />
            </mesh>
          </group>
        )}

        {/* Head Group */}
        <group ref={headRef} position={[0, 0.52, 0]}>
          {/* Face */}
          <mesh castShadow>
            <sphereGeometry args={[0.185, 20, 20]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.65} />
          </mesh>

          {/* Eyes */}
          <mesh position={[-0.065, 0.02, 0.162]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.2} />
          </mesh>
          <mesh position={[0.065, 0.02, 0.162]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.2} />
          </mesh>

          {/* Spectacles Accessory */}
          {customization.accessory === 'spectacles' && (
            <group position={[0, 0.02, 0.175]}>
              <mesh position={[-0.065, 0, 0]}>
                <torusGeometry args={[0.038, 0.006, 8, 18]} />
                <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.2} />
              </mesh>
              <mesh position={[0.065, 0, 0]}>
                <torusGeometry args={[0.038, 0.006, 8, 18]} />
                <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.055, 0.008, 0.008]} />
                <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.2} />
              </mesh>
            </group>
          )}

          {/* Hairstyles */}
          <group>
            {/* Base Hair Cap */}
            <mesh position={[0, 0.055, -0.02]} castShadow>
              <sphereGeometry args={[0.195, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color={customization.hairColor} roughness={0.8} />
            </mesh>

            {customization.hairStyle === 'swept' && (
              <mesh position={[0.03, 0.13, 0.11]} rotation={[0.3, 0.25, -0.2]} castShadow>
                <boxGeometry args={[0.24, 0.08, 0.14]} />
                <meshStandardMaterial color={customization.hairColor} roughness={0.8} />
              </mesh>
            )}

            {customization.hairStyle === 'tousled' && (
              <>
                <mesh position={[-0.08, 0.18, 0.05]} rotation={[0.3, 0, 0.4]} castShadow>
                  <coneGeometry args={[0.06, 0.14, 6]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.8} />
                </mesh>
                <mesh position={[0.08, 0.19, 0.03]} rotation={[0.2, 0, -0.4]} castShadow>
                  <coneGeometry args={[0.06, 0.14, 6]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.21, -0.02]} rotation={[-0.2, 0, 0]} castShadow>
                  <coneGeometry args={[0.07, 0.15, 6]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.8} />
                </mesh>
              </>
            )}

            {customization.hairStyle === 'braids' && (
              <>
                <mesh position={[-0.17, -0.06, -0.04]} rotation={[0.1, 0, 0.15]} castShadow>
                  <capsuleGeometry args={[0.042, 0.24, 6, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.8} />
                </mesh>
                <mesh position={[0.17, -0.06, -0.04]} rotation={[0.1, 0, -0.15]} castShadow>
                  <capsuleGeometry args={[0.042, 0.24, 6, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.8} />
                </mesh>
              </>
            )}

            {customization.hairStyle === 'curly' && (
              <>
                <mesh position={[-0.13, 0.12, 0.05]} castShadow>
                  <sphereGeometry args={[0.09, 10, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.85} />
                </mesh>
                <mesh position={[0.13, 0.12, 0.05]} castShadow>
                  <sphereGeometry args={[0.09, 10, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.18, 0.02]} castShadow>
                  <sphereGeometry args={[0.1, 10, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.85} />
                </mesh>
              </>
            )}

            {customization.hairStyle === 'noble' && (
              <mesh position={[0, 0.06, -0.11]} castShadow>
                <boxGeometry args={[0.3, 0.22, 0.12]} />
                <meshStandardMaterial color={customization.hairColor} roughness={0.75} />
              </mesh>
            )}
          </group>
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[0.24, 0.27, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.26, 6, 10]} />
            <meshStandardMaterial color={customization.cloakColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.35, 0]} castShadow>
            <sphereGeometry args={[0.052, 10, 10]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.65} />
          </mesh>
        </group>

        {/* Right Arm + Equipped Wand */}
        <group ref={rightArmRef} position={[-0.24, 0.27, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.26, 6, 10]} />
            <meshStandardMaterial color={customization.cloakColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.35, 0]} castShadow>
            <sphereGeometry args={[0.052, 10, 10]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.65} />
          </mesh>

          {equippedWandId && (
            <group position={[0, -0.36, 0.12]} rotation={[Math.PI / 2.2, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.011, 0.021, 0.42, 8]} />
                <meshStandardMaterial color={wandColor} roughness={0.45} />
              </mesh>
              <mesh ref={wandTipRef} position={[0, 0.22, 0]}>
                <sphereGeometry args={[0.022, 10, 10]} />
                <meshStandardMaterial
                  color={trailColor}
                  emissive={trailColor}
                  emissiveIntensity={2.2}
                  toneMapped={false}
                />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[0.1, 0.52, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.28, 6, 10]} />
          <meshStandardMaterial color="#1e2433" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.44, 0.04]} castShadow>
          <boxGeometry args={[0.11, 0.09, 0.18]} />
          <meshStandardMaterial color="#271c15" roughness={0.7} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[-0.1, 0.52, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <capsuleGeometry args={[0.068, 0.28, 6, 10]} />
          <meshStandardMaterial color="#1e2433" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.44, 0.04]} castShadow>
          <boxGeometry args={[0.11, 0.09, 0.18]} />
          <meshStandardMaterial color="#271c15" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
};
