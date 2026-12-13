import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Feather, Play, RotateCcw, Settings, UserCheck, Users } from 'lucide-react';
import { readSavedGame, useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';

export const MainMenu: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const saved = readSavedGame();

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#09080c]/92 via-[#09080c]/55 to-transparent p-6 md:p-14 pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 text-xs tracking-[0.28em] uppercase text-[#c9a155]"
      >
        <Feather className="h-3.5 w-3.5 text-[#c9a155]" />
        <span>An Original Dark Fantasy Adventure</span>
      </motion.div>

      <div className="my-auto max-w-xl">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <p className="mb-2 font-display text-xs font-semibold uppercase tracking-[0.38em] text-[#a89066]">
            Chronicles of Astralwick
          </p>
          <h1 className="font-display text-4xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-[#f4e7c8] via-[#d3b06b] to-[#8a6526] drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)] sm:text-6xl">
            THE PHILOSOPHER&apos;S LEGACY
          </h1>
          <div className="mt-3 flex items-center gap-3">
            <span className="h-[1px] w-10 bg-[#8c6d32]" />
            <p className="text-base italic tracking-wide text-[#cbbba0] sm:text-lg">
              Every Legend Begins With a Secret.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.55 }}
          className="mt-9 flex flex-col gap-2.5 max-w-sm"
        >
          {saved && (
            <button
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playUIClick();
                continueSavedGame();
              }}
              className="parchment-panel group flex items-center justify-between rounded px-5 py-3.5 text-left transition hover:border-[#e2c27d]"
            >
              <span className="flex items-center gap-3">
                <RotateCcw className="h-4 w-4 text-[#c9a155]" />
                <span>
                  <span className="block font-display text-sm font-bold tracking-widest text-[#f0e2c3]">
                    CONTINUE CHRONICLE
                  </span>
                  <span className="block text-xs italic text-[#b4a487]">
                    {saved.customization.name} — Chapter {saved.currentChapter}
                  </span>
                </span>
              </span>
              <span className="text-sm text-[#c9a155] transition group-hover:translate-x-1">›</span>
            </button>
          )}

          <button
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playUIClick();
              setScreen('character_creation');
            }}
            className="brass-btn group flex items-center justify-between rounded px-5 py-3.5 text-left transition"
          >
            <span className="flex items-center gap-3">
              <Play className="h-4 w-4" />
              <span className="font-display text-sm font-bold tracking-widest">NEW ADVENTURE</span>
            </span>
            <span className="text-sm font-bold transition group-hover:translate-x-1">›</span>
          </button>

          <button
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playUIClick();
              setScreen('character_creation');
            }}
            className="parchment-card flex items-center gap-3 rounded px-5 py-2.5 text-sm text-[#dcd0b8] transition hover:border-[#c9a155] hover:text-[#f4e7c8]"
          >
            <UserCheck className="h-4 w-4 text-[#c9a155]" />
            <span>Wizard Customization</span>
          </button>

          <button
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playUIClick();
              setActivePanel('multiplayer');
            }}
            className="parchment-card flex items-center gap-3 rounded px-5 py-2.5 text-sm text-[#dcd0b8] transition hover:border-[#c9a155] hover:text-[#f4e7c8]"
          >
            <Users className="h-4 w-4 text-[#c9a155]" />
            <span>Multiplayer &amp; Wizard&apos;s Chess</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playUIClick();
                setActivePanel('settings');
              }}
              className="parchment-card flex items-center justify-center gap-2 rounded px-4 py-2.5 text-xs text-[#d6c8ad] transition hover:border-[#c9a155]"
            >
              <Settings className="h-3.5 w-3.5 text-[#c9a155]" />
              <span>Settings</span>
            </button>
            <button
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playUIClick();
                setActivePanel('howto');
              }}
              className="parchment-card flex items-center justify-center gap-2 rounded px-4 py-2.5 text-xs text-[#d6c8ad] transition hover:border-[#c9a155]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#c9a155]" />
              <span>Grimoire Guide</span>
            </button>
          </div>
        </motion.div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs italic text-[#8e826f]">
        <span>Chapters I–VIII • Realistic PBR &amp; Atmospheric Lighting</span>
        <span>WASD Move • Mouse Orbit • E Interact • 1–6 &amp; F Cast Spell</span>
      </div>
    </div>
  );
};
