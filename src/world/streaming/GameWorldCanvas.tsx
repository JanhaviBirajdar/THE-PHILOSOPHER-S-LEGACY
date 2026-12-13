import React, { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../../core/game-state/useGameStore';
import { ThirdPersonPlayer } from '../../player/controller/ThirdPersonPlayer';
import { SpellProjectiles } from '../../gameplay/spells/SpellProjectiles';
import { MysteriousHomeEnv } from '../environments/MysteriousHomeEnv';
import { MagicalMarketEnv } from '../environments/MagicalMarketEnv';
import { EnchantedTrainEnv } from '../environments/EnchantedTrainEnv';
import { AstralwickCastleEnv } from '../environments/AstralwickCastleEnv';
import { ForbiddenForestEnv } from '../environments/ForbiddenForestEnv';
import { HiddenChambersEnv } from '../environments/HiddenChambersEnv';
import { MainMenuBackdrop } from '../environments/MainMenuBackdrop';
import { CinematicPostProcessing } from '../materials/CinematicAtmosphere';
import { audioEngine } from '../../audio/AudioEngine';

export const GameWorldCanvas: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const currentZone = useGameStore((s) => s.currentZone);
  const quality = useGameStore((s) => s.settings.quality);

  useEffect(() => {
    if (screen === 'main_menu' || screen === 'character_creation') {
      audioEngine.setAmbience('menu');
    } else if (screen === 'playing') {
      const map: Record<string, 'home' | 'market' | 'train' | 'castle' | 'forest' | 'chambers'> = {
        mysterious_home: 'home',
        magical_market: 'market',
        enchanted_train: 'train',
        astralwick_castle: 'castle',
        forbidden_forest: 'forest',
        underground_chambers: 'chambers',
      };
      audioEngine.setAmbience(map[currentZone] ?? 'home');
    } else {
      audioEngine.setAmbience('silent');
    }
  }, [screen, currentZone]);

  const dpr: [number, number] =
    quality === 'low' ? [0.75, 1] : quality === 'medium' ? [1, 1.5] : [1, 2];

  return (
    <div className="fixed inset-0 z-0">
      <Canvas
        shadows={quality !== 'low'}
        dpr={dpr}
        camera={{ fov: 50, near: 0.1, far: 160, position: [0, 3, 9] }}
        gl={{
          antialias: quality !== 'low',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onPointerDown={() => audioEngine.unlock()}
      >
        <Suspense fallback={null}>
          {screen === 'main_menu' || screen === 'character_creation' ? (
            <MainMenuBackdrop showCharacterPreview={screen === 'character_creation'} />
          ) : (
            <Physics gravity={[0, -22, 0]}>
              {currentZone === 'mysterious_home' && <MysteriousHomeEnv />}
              {currentZone === 'magical_market' && <MagicalMarketEnv />}
              {currentZone === 'enchanted_train' && <EnchantedTrainEnv />}
              {currentZone === 'astralwick_castle' && <AstralwickCastleEnv />}
              {currentZone === 'forbidden_forest' && <ForbiddenForestEnv />}
              {currentZone === 'underground_chambers' && <HiddenChambersEnv />}
              <ThirdPersonPlayer />
              <SpellProjectiles />
            </Physics>
          )}
          <CinematicPostProcessing quality={quality} />
        </Suspense>
      </Canvas>
      <div className="cinema-vignette pointer-events-none fixed inset-0 z-[1]" />
    </div>
  );
};
