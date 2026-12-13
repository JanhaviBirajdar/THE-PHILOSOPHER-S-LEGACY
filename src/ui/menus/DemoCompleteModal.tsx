import React from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, Compass, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { SPELL_CATALOG, WAND_CATALOG, useGameStore } from '../../core/game-state/useGameStore';

export const DemoCompleteModal: React.FC = () => {
  const customization = useGameStore((s) => s.customization);
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const unlockedSpells = useGameStore((s) => s.unlockedSpells);
  const inventory = useGameStore((s) => s.inventory);
  const setScreen = useGameStore((s) => s.setScreen);
  const lastSavedAt = useGameStore((s) => s.lastSavedAt);

  const wand = WAND_CATALOG.find((w) => w.id === equippedWandId);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xl pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-400/45 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 p-7 shadow-2xl"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/20">
            <Award className="h-7 w-7 text-amber-300" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">
            Milestone 1 Complete
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-amber-200">
            ARCHIVE GATE UNSEALED
          </h2>
          <p className="mt-2 max-w-lg text-sm text-slate-300">
            Well done, <span className="font-semibold text-amber-200">{customization.name}</span>. You have uncovered the mysteries of Bramblewood Cottage, bound your first wand, and mastered the trial of Lanternwick Market.
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Wand2 className="h-4 w-4" />
              <span>Bound Wand &amp; Spells</span>
            </div>
            <p className="mt-2 text-sm font-medium text-white">{wand?.name ?? 'None'}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {unlockedSpells.map((sp) => (
                <span
                  key={sp}
                  className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-xs text-sky-200"
                >
                  {SPELL_CATALOG[sp].name}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Archive &amp; Save Status</span>
            </div>
            <p className="mt-2 text-sm text-slate-200">
              Collected Items: <span className="font-bold text-amber-200">{inventory.length}</span>
            </p>
            <p className="mt-1 text-xs text-emerald-300/80">
              Progress Auto-Saved {lastSavedAt ? `at ${new Date(lastSavedAt).toLocaleTimeString()}` : '(Local Storage)'}
            </p>
          </div>
        </div>

        {/* Next Chapter Preview */}
        <div className="mt-4 rounded-xl border border-indigo-400/35 bg-indigo-950/35 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
            <Compass className="h-4 w-4" />
            <span>Next Chapter Preview: Chapter III — The Enchanted Express</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Beyond the Archive Gate waits Platform Astralis, where the steam-bound Enchanted Express departs through misty mountain passes toward Astralwick Castle. Meet fellow students, brew your first Lumina Draught, and uncover the hidden Alchemist&apos;s Vault!
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setScreen('playing')}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 hover:from-amber-400 hover:to-amber-500"
          >
            <Sparkles className="h-4 w-4" />
            <span>Continue Free Roam</span>
          </button>
          <button
            onClick={() => setScreen('main_menu')}
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-amber-400/50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Return to Main Menu</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
