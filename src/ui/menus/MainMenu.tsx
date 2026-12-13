import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Play, RotateCcw, Settings, Sparkles, UserCheck, Users } from 'lucide-react';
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
      className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-slate-950/85 via-slate-950/45 to-transparent p-6 md:p-12 pointer-events-auto"
    >
      {/* Top Badge */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-amber-300/80"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
        <span>Milestone 1 Vertical Slice • Playable 3D Open-World Adventure</span>
      </motion.div>

      {/* Hero Title + Menu Buttons */}
      <div className="my-auto max-w-xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.35em] text-sky-300/90">
            Astralwick Chronicles
          </p>
          <h1 className="font-display text-4xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-300 to-amber-600 drop-shadow-[0_4px_24px_rgba(251,191,36,0.35)] sm:text-6xl">
            THE PHILOSOPHER&apos;S LEGACY
          </h1>
          <p className="mt-3 text-sm italic text-slate-300 sm:text-base">
            &ldquo;Discover the Magic. Uncover the Mystery. Become a Legend.&rdquo;
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="mt-8 flex flex-col gap-2.5 max-w-sm"
        >
          {saved && (
            <button
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playUIClick();
                continueSavedGame();
              }}
              className="group flex items-center justify-between rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-500/25 to-amber-700/20 px-5 py-3.5 text-left backdrop-blur-md transition hover:border-amber-300 hover:from-amber-500/35 hover:to-amber-700/30"
            >
              <span className="flex items-center gap-3">
                <RotateCcw className="h-5 w-5 text-amber-300" />
                <span>
                  <span className="block font-display text-sm font-bold tracking-wider text-amber-100">
                    CONTINUE ADVENTURE
                  </span>
                  <span className="block text-xs text-amber-200/75">
                    {saved.customization.name} • Chapter {saved.currentChapter}
                  </span>
                </span>
              </span>
              <span className="text-xs text-amber-300 opacity-75 group-hover:translate-x-0.5 transition">→</span>
            </button>
          )}

          <button
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playUIClick();
              setScreen('character_creation');
            }}
            className="group flex items-center justify-between rounded-xl border border-amber-300/40 bg-slate-900/75 px-5 py-3.5 text-left backdrop-blur-md transition hover:border-amber-300 hover:bg-slate-800/85"
          >
            <span className="flex items-center gap-3">
              <Play className="h-5 w-5 text-amber-300" />
              <span className="font-display text-sm font-bold tracking-wider text-amber-50">
                NEW ADVENTURE
              </span>
            </span>
            <span className="text-xs text-amber-300 opacity-75 group-hover:translate-x-0.5 transition">→</span>
          </button>

          <button
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playUIClick();
              setScreen('character_creation');
            }}
            className="flex items-center gap-3 rounded-xl border border-slate-700/70 bg-slate-900/60 px-5 py-3 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:border-sky-400/50 hover:text-white"
          >
            <UserCheck className="h-4 w-4 text-sky-300" />
            <span>Character Customization</span>
          </button>

          <button
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playUIClick();
              setActivePanel('multiplayer');
            }}
            className="flex items-center gap-3 rounded-xl border border-slate-700/70 bg-slate-900/60 px-5 py-3 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:border-sky-400/50 hover:text-white"
          >
            <Users className="h-4 w-4 text-emerald-300" />
            <span>Multiplayer &amp; Co-op Chess</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playUIClick();
                setActivePanel('settings');
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/60 px-4 py-2.5 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-amber-300/50"
            >
              <Settings className="h-4 w-4 text-amber-300" />
              <span>Settings</span>
            </button>
            <button
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playUIClick();
                setActivePanel('howto');
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/60 px-4 py-2.5 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-amber-300/50"
            >
              <BookOpen className="h-4 w-4 text-sky-300" />
              <span>How to Play</span>
            </button>
          </div>
        </motion.div>
      </div>

      {/* Footer Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Original Fantasy Adventure • WebGL / Three.js / Rapier Physics</span>
        <span>WASD Move • Mouse Rotate • E Interact • F Cast Spell</span>
      </div>
    </div>
  );
};
