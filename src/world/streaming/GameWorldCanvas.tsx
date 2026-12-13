import React, { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { useGameStore } from '../../core/game-state/useGameStore';
import { ThirdPersonPlayer } from '../../player/controller/ThirdPersonPlayer';
import { SpellProjectiles } from '../../gameplay/spells/SpellProjectiles';
import { MysteriousHomeEnv } from '../environments/MysteriousHomeEnv';
import { MagicalMarketEnv } from '../environments/MagicalMarketEnv';
import { MainMenuBackdrop } from '../environments/MainMenuBackdrop';
import { audioEngine } from '../../audio/AudioEngine';

export const GameWorldCanvas: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const currentZone = useGameStore((s) => s.currentZone);
  const quality = useGameStore((s) => s.settings.quality);

  useEffect(() => {
    if (screen === 'main_menu' || screen === 'character_creation') {
      audioEngine.setAmbience('menu');
    } else if (screen === 'playing') {
      audioEngine.setAmbience(currentZone === 'magical_market' ? 'market' : 'home');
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
        camera={{ fov: 55, near: 0.1, far: 140, position: [0, 3, 9] }}
        gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
        onPointerDown={() => audioEngine.unlock()}
      >
        <Suspense fallback={null}>
          {screen === 'main_menu' || screen === 'character_creation' ? (
            <MainMenuBackdrop showCharacterPreview={screen === 'character_creation'} />
          ) : (
            <Physics gravity={[0, -22, 0]}>
              {currentZone === 'mysterious_home' && <MysteriousHomeEnv />}
              {currentZone === 'magical_market' && <MagicalMarketEnv />}
              <ThirdPersonPlayer />
              <SpellProjectiles />
            </Physics>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
};
