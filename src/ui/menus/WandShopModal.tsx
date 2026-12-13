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
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-3xl rounded-lg p-6"
      >
        <div className="flex items-start justify-between border-b border-[#8c6d32]/35 pb-4">
          <div>
            <p className="font-display text-[11px] uppercase tracking-[0.28em] text-[#c9a155]">Vespera&apos;s Fine Wands</p>
            <h2 className="font-display text-2xl font-bold text-[#f0e2c3]">Select Your Bound Wand</h2>
            <p className="mt-1 text-sm italic text-[#b4a487]">
              Each hand-turned wand houses a rare core and shapes your spellcraft resonance.
            </p>
          </div>
          <button onClick={() => setActivePanel('none')} className="rounded p-1.5 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
          {WAND_CATALOG.map((wand) => {
            const isEquipped = equippedWandId === wand.id;
            return (
              <div
                key={wand.id}
                className={`flex flex-col justify-between rounded border p-4 transition ${
                  isEquipped ? 'border-[#d3b06b] bg-[#c9a155]/15' : 'parchment-card hover:border-[#8c6d32]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: wand.trailColor }} />
                      <h3 className="font-display text-sm font-bold text-[#f0e2c3]">{wand.name}</h3>
                    </div>
                    {isEquipped && <Check className="h-4 w-4 text-[#d3b06b]" />}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs text-[#d6c8ad]">
                    <div className="rounded bg-[#120f0c] px-2 py-1">
                      <span className="text-[#8e826f]">Wood:</span> {wand.wood}
                    </div>
                    <div className="rounded bg-[#120f0c] px-2 py-1">
                      <span className="text-[#8e826f]">Core:</span> {wand.core}
                    </div>
                    <div className="rounded bg-[#120f0c] px-2 py-1">
                      <span className="text-[#8e826f]">Length:</span> {wand.length}
                    </div>
                    <div className="rounded bg-[#120f0c] px-2 py-1">
                      <span className="text-[#8e826f]">Flex:</span> {wand.flexibility}
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs italic text-[#b4a487]">{wand.description}</p>
                </div>

                <button
                  onClick={() => {
                    audioEngine.playChime(1.25);
                    equipWand(wand.id);
                  }}
                  className={`mt-4 flex items-center justify-center gap-2 rounded py-2 font-display text-xs font-bold uppercase tracking-widest transition ${
                    isEquipped
                      ? 'border border-[#c9a155]/50 bg-[#c9a155]/20 text-[#e8d5a8]'
                      : 'brass-btn'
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
