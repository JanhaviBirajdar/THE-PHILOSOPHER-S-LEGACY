import React from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, Wand2, X } from 'lucide-react';
import { WAND_CATALOG, useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';

export const WandShopModal: React.FC = () => {
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const equipWand = useGameStore((s) => s.equipWand);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-3xl rounded-2xl border border-amber-400/40 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-amber-400">Vespera&apos;s Fine Wands</p>
            <h2 className="font-display text-2xl font-bold text-amber-100">Choose Your Bound Wand</h2>
            <p className="mt-1 text-xs text-slate-400">
              Each handcrafted wand channels a distinct elemental spark and customizes your spell trail.
            </p>
          </div>
          <button
            onClick={() => setActivePanel('none')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
          {WAND_CATALOG.map((wand) => {
            const isEquipped = equippedWandId === wand.id;
            return (
              <div
                key={wand.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  isEquipped
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-slate-700/80 bg-slate-950/70 hover:border-amber-300/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3.5 w-3.5 rounded-full shadow"
                        style={{ backgroundColor: wand.trailColor, boxShadow: `0 0 12px ${wand.trailColor}` }}
                      />
                      <h3 className="font-display text-base font-bold text-amber-100">{wand.name}</h3>
                    </div>
                    {isEquipped && <Check className="h-4 w-4 text-amber-300" />}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                    <div className="rounded bg-slate-900/90 px-2 py-1">
                      <span className="text-slate-500">Wood:</span> {wand.wood}
                    </div>
                    <div className="rounded bg-slate-900/90 px-2 py-1">
                      <span className="text-slate-500">Core:</span> {wand.core}
                    </div>
                    <div className="rounded bg-slate-900/90 px-2 py-1">
                      <span className="text-slate-500">Length:</span> {wand.length}
                    </div>
                    <div className="rounded bg-slate-900/90 px-2 py-1">
                      <span className="text-slate-500">Flex:</span> {wand.flexibility}
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs text-slate-400">{wand.description}</p>
                </div>

                <button
                  onClick={() => {
                    audioEngine.playChime(1.25);
                    equipWand(wand.id);
                  }}
                  className={`mt-4 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
                    isEquipped
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/50'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500'
                  }`}
                >
                  {isEquipped ? <Sparkles className="h-3.5 w-3.5" /> : <Wand2 className="h-3.5 w-3.5" />}
                  <span>{isEquipped ? 'Currently Bound' : 'Bind This Wand'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
