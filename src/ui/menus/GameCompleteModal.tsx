import React from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { EndingId } from '../../core/game-state/types';
import { useGameStore } from '../../core/game-state/useGameStore';

const ENDING_INFO: Record<EndingId, { title: string; badge: string; epilogue: string }> = {
  ending_guardian: {
    title: 'ENDING I: GUARDIAN OF THE REALM',
    badge: 'Astralwick Shield Ending',
    epilogue:
      'You wove the Philosopher\'s Relic into Astralwick\'s ancient wards. For generations to come, the academy stands radiant and unbreakable, watched over by the wisest young mage of your age.',
  },
  ending_seeker: {
    title: 'ENDING II: SEEKER OF ETERNAL TRUTH',
    badge: 'Alchemical Wisdom Ending',
    epilogue:
      'You entrusted the Stone\'s secrets to the Founding Archive, unlocking gentle healing elixirs for all across the realm while denying Malakor\'s selfish ambitions forever.',
  },
  ending_destroyer: {
    title: 'ENDING III: BREAKER OF CHAINS',
    badge: 'Shattered Stone Ending',
    epilogue:
      'With one decisive invocation, you dissolved the crimson Stone into harmless starlight dust—ensuring no tyrant or shadow mage could ever wield immortality at another\'s cost.',
  },
};

export const GameCompleteModal: React.FC = () => {
  const endingUnlocked = useGameStore((s) => s.endingUnlocked) ?? 'ending_seeker';
  const customization = useGameStore((s) => s.customization);
  const unlockedSpells = useGameStore((s) => s.unlockedSpells);
  const creatures = useGameStore((s) => s.creatures);
  const quests = useGameStore((s) => s.quests);
  const setScreen = useGameStore((s) => s.setScreen);

  const info = ENDING_INFO[endingUnlocked];
  const completedCount = quests.filter((q) => q.status === 'completed').length;
  const befriendedCount = creatures.filter((c) => c.befriended).length;

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-2xl rounded-lg p-8 text-center"
      >
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#c9a155]/60 bg-[#c9a155]/15">
          <Award className="h-8 w-8 text-[#d3b06b]" />
        </div>
        <p className="font-display text-xs font-bold uppercase tracking-[0.3em] text-[#b9934c]">{info.badge}</p>
        <h2 className="mt-1 font-display text-3xl font-bold text-[#f0e2c3]">{info.title}</h2>
        <p className="mt-3 text-base italic leading-relaxed text-[#d6c8ad]">{info.epilogue}</p>

        <div className="mt-6 grid grid-cols-3 gap-3 text-xs">
          <div className="parchment-card rounded p-3">
            <div className="text-[#9f927d]">Quests Fulfilled</div>
            <div className="mt-1 font-display text-lg font-bold text-[#e8d5a8]">{completedCount} / {quests.length}</div>
          </div>
          <div className="parchment-card rounded p-3">
            <div className="text-[#9f927d]">Spells Mastered</div>
            <div className="mt-1 font-display text-lg font-bold text-[#e8d5a8]">{unlockedSpells.length} / 6</div>
          </div>
          <div className="parchment-card rounded p-3">
            <div className="text-[#9f927d]">Creatures Befriended</div>
            <div className="mt-1 font-display text-lg font-bold text-[#7fb88c]">{befriendedCount} / {creatures.length}</div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs italic text-[#7fb88c]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{customization.name}&apos;s Chronicle has been sealed in the Archive.</span>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setScreen('playing')}
            className="brass-btn flex items-center gap-2 rounded px-5 py-2.5 font-display text-xs font-bold uppercase tracking-widest"
          >
            <Sparkles className="h-4 w-4" />
            <span>Continue Exploring</span>
          </button>
          <button
            onClick={() => setScreen('main_menu')}
            className="parchment-card flex items-center gap-2 rounded px-5 py-2.5 font-display text-xs font-bold uppercase tracking-widest text-[#e8d5a8] hover:border-[#c9a155]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
