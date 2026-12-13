import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayerCustomization } from '../../core/game-state/types';
import { WAND_CATALOG } from '../../core/game-state/useGameStore';
import { worldRegistry } from '../../core/engine/WorldRegistry';
import { getClothTexture } from '../../world/materials/ProceduralTextures';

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
  const wandColor = wandDef?.color ?? '#6b4d35';
  const trailColor = wandDef?.trailColor ?? '#e5b95c';

  const cloakTex = useMemo(() => getClothTexture(customization.cloakColor), [customization.cloakColor]);

  const tunicColor =
    customization.outfitStyle === 'scholar'
      ? '#1d1e24'
      : customization.outfitStyle === 'traveler'
        ? '#2d241e'
        : '#1e2724';
  const tunicTex = useMemo(() => getClothTexture(tunicColor), [tunicColor]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (previewMode && rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.35) * 0.35;
    }

    const anim = animOverride ?? (previewMode ? 'idle' : worldRegistry.playerAnimState);

    let speed = 0;
    let strideAmp = 0;
    let armSwing = 0;
    let bodyBob = 0;
    let torsoTilt = 0;

    if (anim === 'walk') {
      speed = 7.2;
      strideAmp = 0.46;
      armSwing = 0.38;
      bodyBob = Math.abs(Math.sin(t * speed)) * 0.035;
      torsoTilt = 0.06;
    } else if (anim === 'run') {
      speed = 11.8;
      strideAmp = 0.78;
      armSwing = 0.68;
      bodyBob = Math.abs(Math.sin(t * speed)) * 0.07;
      torsoTilt = 0.16;
    } else if (anim === 'crouch') {
      bodyBob = -0.22;
      torsoTilt = 0.24;
    } else {
      bodyBob = Math.sin(t * 1.9) * 0.012;
    }

    const legPhase = Math.sin(t * speed);

    if (torsoRef.current) {
      torsoRef.current.position.y = THREE.MathUtils.damp(torsoRef.current.position.y, 0.94 + bodyBob, 12, dt);
      torsoRef.current.rotation.x = THREE.MathUtils.damp(torsoRef.current.rotation.x, torsoTilt, 10, dt);
    }

    if (headRef.current) {
      const headBob = anim === 'celebrate' ? Math.sin(t * 5) * 0.1 : Math.sin(t * 1.2) * 0.025;
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, headBob, 8, dt);
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, anim === 'crouch' ? -0.15 : 0, 8, dt);
    }

    if (leftLegRef.current && rightLegRef.current) {
      let targetL = 0;
      let targetR = 0;
      if (anim === 'jump' || anim === 'fall') {
        targetL = 0.4;
        targetR = -0.32;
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
      let targetRArmZ = -0.09;
      let targetLArmZ = 0.09;

      if (anim === 'cast') {
        targetRArmX = -1.42;
        targetRArmZ = -0.04;
        targetLArmX = -0.25;
      } else if (anim === 'collect') {
        targetRArmX = -0.9;
        targetLArmX = -0.6;
      } else if (anim === 'celebrate') {
        targetRArmX = -2.1 + Math.sin(t * 7) * 0.2;
        targetLArmX = -2.0 - Math.sin(t * 7) * 0.2;
        targetRArmZ = -0.28;
        targetLArmZ = 0.28;
      } else if (anim === 'jump' || anim === 'fall') {
        targetRArmX = -0.7;
        targetLArmX = -0.7;
        targetRArmZ = -0.32;
        targetLArmZ = 0.32;
      } else if (equippedWandId && anim === 'idle') {
        targetRArmX = -0.18 + Math.sin(t * 1.8) * 0.03;
      }

      leftArmRef.current.rotation.x = THREE.MathUtils.damp(leftArmRef.current.rotation.x, targetLArmX, 12, dt);
      leftArmRef.current.rotation.z = THREE.MathUtils.damp(leftArmRef.current.rotation.z, targetLArmZ, 12, dt);
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, targetRArmX, 14, dt);
      rightArmRef.current.rotation.z = THREE.MathUtils.damp(rightArmRef.current.rotation.z, targetRArmZ, 12, dt);
    }

    if (cloakRef.current) {
      const flutter =
        anim === 'run'
          ? 0.38 + Math.sin(t * 12) * 0.07
          : anim === 'walk'
            ? 0.18 + Math.sin(t * 7) * 0.04
            : anim === 'jump' || anim === 'fall'
              ? 0.45
              : 0.05 + Math.sin(t * 2) * 0.02;
      cloakRef.current.rotation.x = THREE.MathUtils.damp(cloakRef.current.rotation.x, flutter, 8, dt);
    }

    if (wandTipRef.current) {
      wandTipRef.current.scale.setScalar(anim === 'cast' ? 1.65 : 0.85 + Math.sin(t * 3.5) * 0.15);
    }
  });

  const shirtAccent =
    customization.outfitStyle === 'scholar'
      ? '#cfc6b4'
      : customization.outfitStyle === 'traveler'
        ? '#b7a68e'
        : '#bfc2bd';

  return (
    <group ref={rootRef}>
      {/* Natural Human Upper Body (~1.72m full height) */}
      <group ref={torsoRef} position={[0, 0.94, 0]}>
        {/* Tailored Chest & Waist */}
        <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.175, 0.145, 0.46, 16]} />
          <meshStandardMaterial map={tunicTex.map} bumpMap={tunicTex.bumpMap} bumpScale={0.015} roughness={0.85} />
        </mesh>

        {/* Shoulder Mantle */}
        <mesh castShadow position={[0, 0.37, 0]}>
          <boxGeometry args={[0.38, 0.09, 0.21]} />
          <meshStandardMaterial map={tunicTex.map} bumpMap={tunicTex.bumpMap} bumpScale={0.015} roughness={0.85} />
        </mesh>

        {/* Shirt Collar & Necktie / Cravat */}
        <mesh position={[0, 0.34, 0.095]} castShadow>
          <boxGeometry args={[0.11, 0.16, 0.04]} />
          <meshStandardMaterial color={shirtAccent} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.25, 0.112]}>
          <boxGeometry args={[0.04, 0.2, 0.02]} />
          <meshStandardMaterial color={customization.cloakColor} roughness={0.65} />
        </mesh>

        {/* Leather Belt & Antique Brass Buckle */}
        <mesh position={[0, -0.02, 0]} castShadow>
          <cylinderGeometry args={[0.152, 0.155, 0.055, 16]} />
          <meshStandardMaterial color="#2a1c13" roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.02, 0.152]}>
          <boxGeometry args={[0.055, 0.045, 0.025]} />
          <meshStandardMaterial color="#b9934c" metalness={0.82} roughness={0.28} />
        </mesh>

        {/* Flowing Tailored Cloak & Lapel Trim */}
        <mesh ref={cloakRef} position={[0, 0.38, -0.09]} castShadow>
          <coneGeometry args={[0.3, 1.05, 16, 1, true, Math.PI * 0.62, Math.PI * 0.76]} />
          <meshStandardMaterial
            map={cloakTex.map}
            bumpMap={cloakTex.bumpMap}
            bumpScale={0.02}
            roughness={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.39, -0.01]} castShadow>
          <cylinderGeometry args={[0.19, 0.22, 0.09, 16]} />
          <meshStandardMaterial map={cloakTex.map} bumpMap={cloakTex.bumpMap} bumpScale={0.018} roughness={0.86} />
        </mesh>

        {/* Scarf Accessory */}
        {customization.accessory === 'scarf' && (
          <group position={[0, 0.42, 0.01]}>
            <mesh castShadow>
              <torusGeometry args={[0.115, 0.032, 8, 20]} />
              <meshStandardMaterial color="#6e2323" roughness={0.9} />
            </mesh>
            <mesh position={[0.06, -0.16, 0.11]} rotation={[0.08, 0, -0.1]} castShadow>
              <boxGeometry args={[0.065, 0.28, 0.022]} />
              <meshStandardMaterial color="#8c6230" roughness={0.9} />
            </mesh>
          </group>
        )}

        {/* Leather Satchel */}
        {customization.accessory === 'satchel' && (
          <group position={[-0.18, 0.02, 0.02]}>
            <mesh castShadow>
              <boxGeometry args={[0.065, 0.18, 0.2]} />
              <meshStandardMaterial color="#442b1a" roughness={0.75} />
            </mesh>
          </group>
        )}

        {/* Tapered Neck & Natural Sculpted Human Head */}
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.052, 0.062, 0.12, 12]} />
          <meshStandardMaterial color={customization.skinTone} roughness={0.62} />
        </mesh>

        <group ref={headRef} position={[0, 0.59, 0]}>
          {/* Cranium */}
          <mesh castShadow scale={[0.92, 1.08, 0.98]}>
            <sphereGeometry args={[0.135, 22, 22]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.6} />
          </mesh>
          {/* Jaw / Chin Contour */}
          <mesh position={[0, -0.055, 0.025]} castShadow scale={[0.78, 0.72, 0.85]}>
            <sphereGeometry args={[0.11, 16, 14]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.62} />
          </mesh>
          {/* Subtle Nose Bridge */}
          <mesh position={[0, -0.01, 0.128]} rotation={[-0.18, 0, 0]}>
            <boxGeometry args={[0.022, 0.048, 0.028]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.62} />
          </mesh>

          {/* Realistic Layered Eyes (Sclera + Iris) & Brows */}
          {[-0.046, 0.046].map((ex, i) => (
            <group key={i} position={[ex, 0.015, 0.116]}>
              <mesh scale={[1.2, 0.78, 0.5]}>
                <sphereGeometry args={[0.016, 10, 10]} />
                <meshStandardMaterial color="#efeae1" roughness={0.25} />
              </mesh>
              <mesh position={[0, 0, 0.007]}>
                <sphereGeometry args={[0.009, 8, 8]} />
                <meshStandardMaterial color="#27323f" roughness={0.15} />
              </mesh>
              {/* Eyebrow */}
              <mesh position={[0, 0.022, 0.004]} rotation={[0, 0, i === 0 ? 0.06 : -0.06]}>
                <boxGeometry args={[0.032, 0.007, 0.008]} />
                <meshStandardMaterial color={customization.hairColor} roughness={0.85} />
              </mesh>
            </group>
          ))}

          {/* Antique Brass Spectacles */}
          {customization.accessory === 'spectacles' && (
            <group position={[0, 0.015, 0.134]}>
              <mesh position={[-0.046, 0, 0]}>
                <torusGeometry args={[0.026, 0.004, 8, 18]} />
                <meshStandardMaterial color="#b9934c" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[0.046, 0, 0]}>
                <torusGeometry args={[0.026, 0.004, 8, 18]} />
                <meshStandardMaterial color="#b9934c" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.038, 0.005, 0.005]} />
                <meshStandardMaterial color="#b9934c" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          )}

          {/* Hairstyles */}
          <group>
            <mesh position={[0, 0.04, -0.015]} castShadow scale={[0.96, 1.05, 1.02]}>
              <sphereGeometry args={[0.142, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color={customization.hairColor} roughness={0.82} />
            </mesh>
            {customization.hairStyle === 'swept' && (
              <mesh position={[0.025, 0.09, 0.08]} rotation={[0.35, 0.2, -0.18]} castShadow>
                <boxGeometry args={[0.18, 0.055, 0.11]} />
                <meshStandardMaterial color={customization.hairColor} roughness={0.82} />
              </mesh>
            )}
            {customization.hairStyle === 'tousled' && (
              <>
                <mesh position={[-0.05, 0.14, 0.04]} rotation={[0.3, 0, 0.35]} castShadow>
                  <coneGeometry args={[0.045, 0.1, 6]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.85} />
                </mesh>
                <mesh position={[0.05, 0.14, 0.02]} rotation={[0.2, 0, -0.35]} castShadow>
                  <coneGeometry args={[0.045, 0.1, 6]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.85} />
                </mesh>
              </>
            )}
            {customization.hairStyle === 'braids' && (
              <>
                <mesh position={[-0.125, -0.05, -0.03]} rotation={[0.1, 0, 0.12]} castShadow>
                  <capsuleGeometry args={[0.032, 0.22, 6, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.82} />
                </mesh>
                <mesh position={[0.125, -0.05, -0.03]} rotation={[0.1, 0, -0.12]} castShadow>
                  <capsuleGeometry args={[0.032, 0.22, 6, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.82} />
                </mesh>
              </>
            )}
            {customization.hairStyle === 'curly' && (
              <>
                <mesh position={[-0.095, 0.09, 0.03]} castShadow>
                  <sphereGeometry args={[0.068, 10, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.88} />
                </mesh>
                <mesh position={[0.095, 0.09, 0.03]} castShadow>
                  <sphereGeometry args={[0.068, 10, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.88} />
                </mesh>
                <mesh position={[0, 0.13, 0.01]} castShadow>
                  <sphereGeometry args={[0.075, 10, 10]} />
                  <meshStandardMaterial color={customization.hairColor} roughness={0.88} />
                </mesh>
              </>
            )}
            {customization.hairStyle === 'noble' && (
              <mesh position={[0, 0.02, -0.095]} castShadow>
                <boxGeometry args={[0.22, 0.2, 0.09]} />
                <meshStandardMaterial color={customization.hairColor} roughness={0.78} />
              </mesh>
            )}
          </group>
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[0.21, 0.35, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.044, 0.28, 6, 10]} />
            <meshStandardMaterial map={cloakTex.map} bumpMap={cloakTex.bumpMap} bumpScale={0.015} roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.37, 0]} castShadow>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.62} />
          </mesh>
        </group>

        {/* Right Arm + Detailed Carved Wand */}
        <group ref={rightArmRef} position={[-0.21, 0.35, 0]}>
          <mesh position={[0, -0.19, 0]} castShadow>
            <capsuleGeometry args={[0.044, 0.28, 6, 10]} />
            <meshStandardMaterial map={cloakTex.map} bumpMap={cloakTex.bumpMap} bumpScale={0.015} roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.37, 0]} castShadow>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color={customization.skinTone} roughness={0.62} />
          </mesh>

          {equippedWandId && (
            <group position={[0, -0.38, 0.13]} rotation={[Math.PI / 2.15, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.008, 0.018, 0.42, 8]} />
                <meshStandardMaterial color={wandColor} roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.16, 0]}>
                <cylinderGeometry args={[0.02, 0.022, 0.08, 8]} />
                <meshStandardMaterial color="#b9934c" metalness={0.75} roughness={0.35} />
              </mesh>
              <mesh ref={wandTipRef} position={[0, 0.22, 0]}>
                <sphereGeometry args={[0.015, 10, 10]} />
                <meshStandardMaterial color={trailColor} emissive={trailColor} emissiveIntensity={2.0} toneMapped={false} />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* Natural Proportion Legs & Leather Boots */}
      <group ref={leftLegRef} position={[0.085, 0.54, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow>
          <capsuleGeometry args={[0.056, 0.34, 6, 10]} />
          <meshStandardMaterial color="#18191e" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.49, 0.035]} castShadow>
          <boxGeometry args={[0.088, 0.085, 0.175]} />
          <meshStandardMaterial color="#231914" roughness={0.7} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[-0.085, 0.54, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow>
          <capsuleGeometry args={[0.056, 0.34, 6, 10]} />
          <meshStandardMaterial color="#18191e" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.49, 0.035]} castShadow>
          <boxGeometry args={[0.088, 0.085, 0.175]} />
          <meshStandardMaterial color="#231914" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
};
