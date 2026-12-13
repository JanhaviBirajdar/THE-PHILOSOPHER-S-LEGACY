import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { WizardCharacterModel } from '../../characters/player/WizardCharacterModel';
import { useGameStore } from '../../core/game-state/useGameStore';

interface MainMenuBackdropProps {
  showCharacterPreview: boolean;
}

export const MainMenuBackdrop: React.FC<MainMenuBackdropProps> = ({ showCharacterPreview }) => {
  const customization = useGameStore((s) => s.customization);
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const quality = useGameStore((s) => s.settings.quality);

  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const orbRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.25;
      ring1Ref.current.rotation.x = Math.sin(t * 0.4) * 0.25;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = t * 0.35;
      ring2Ref.current.rotation.z = -t * 0.18;
    }
    if (orbRef.current) {
      orbRef.current.position.y = 2.6 + Math.sin(t * 1.4) * 0.2;
    }
    state.camera.position.lerp(
      new THREE.Vector3(showCharacterPreview ? 1.8 : 0, showCharacterPreview ? 1.65 : 2.3, showCharacterPreview ? 4.2 : 8.5),
      0.06
    );
    state.camera.lookAt(showCharacterPreview ? 0.55 : 0, showCharacterPreview ? 1.05 : 1.8, 0);
  });

  const sparkleCount = quality === 'low' ? 35 : quality === 'medium' ? 75 : 130;

  return (
    <group>
      <color attach="background" args={['#070a14']} />
      <fog attach="fog" args={['#070a14', 9, 32]} />
      <ambientLight intensity={0.55} color="#a5b4fc" />
      <directionalLight position={[5, 8, 6]} intensity={1.6} color="#fde68a" />
      <pointLight position={[-4, 3, 4]} intensity={4} color="#38bdf8" distance={14} decay={2} />

      {/* Ancient Stone Dais */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <cylinderGeometry args={[3.2, 3.8, 0.4, 32]} />
        <meshStandardMaterial color="#1e2436" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.1, 2.3, 48]} />
        <meshStandardMaterial color="#d4af37" emissive="#fbbf24" emissiveIntensity={1.2} />
      </mesh>

      {showCharacterPreview ? (
        <group position={[0, 0, 0]}>
          <WizardCharacterModel
            customization={customization}
            equippedWandId={equippedWandId ?? 'wand_silverwood'}
            previewMode
          />
        </group>
      ) : (
        <group>
          {/* Floating Astral Philosopher's Relic */}
          <Float speed={1.6} rotationIntensity={0.4} floatIntensity={0.5}>
            <mesh ref={orbRef} position={[0, 2.6, 0]}>
              <octahedronGeometry args={[0.68, 0]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={2.1}
                metalness={0.3}
                roughness={0.2}
                toneMapped={false}
              />
            </mesh>
          </Float>
          <mesh ref={ring1Ref} position={[0, 2.6, 0]}>
            <torusGeometry args={[1.65, 0.045, 10, 48]} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh ref={ring2Ref} position={[0, 2.6, 0]}>
            <torusGeometry args={[2.2, 0.035, 10, 48]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.2} />
          </mesh>

          {/* Floating Candle Lanterns */}
          {[
            [-3.8, 2.4, -2.5],
            [3.9, 3.0, -3.0],
            [-2.5, 4.1, -4.5],
            [2.6, 3.8, -4.0],
            [-5.2, 3.2, -1.0],
            [5.0, 2.2, -1.5],
          ].map((pos, idx) => (
            <Float key={idx} speed={1.2 + idx * 0.15} floatIntensity={0.6}>
              <group position={pos as [number, number, number]}>
                <mesh>
                  <cylinderGeometry args={[0.07, 0.07, 0.35, 8]} />
                  <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.8} />
                </mesh>
                <mesh position={[0, 0.24, 0]}>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshBasicMaterial color="#fde047" />
                </mesh>
              </group>
            </Float>
          ))}
        </group>
      )}

      <Sparkles count={sparkleCount} scale={[16, 7, 14]} position={[0, 2.5, -1]} size={2.4} speed={0.35} color="#fde68a" />
    </group>
  );
};
