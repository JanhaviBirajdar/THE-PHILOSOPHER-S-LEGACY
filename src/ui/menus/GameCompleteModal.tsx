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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-xl pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl rounded-2xl border border-amber-400/50 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 p-8 text-center shadow-2xl"
      >
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/20">
          <Award className="h-8 w-8 text-amber-300" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-sky-300">{info.badge}</p>
        <h2 className="mt-1 font-display text-3xl font-extrabold text-amber-200">{info.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{info.epilogue}</p>

        <div className="mt-6 grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
            <div className="text-slate-400">Quests Completed</div>
            <div className="mt-1 text-lg font-bold text-amber-200">{completedCount} / {quests.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
            <div className="text-slate-400">Spells Mastered</div>
            <div className="mt-1 text-lg font-bold text-sky-300">{unlockedSpells.length} / 6</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3">
            <div className="text-slate-400">Creatures Befriended</div>
            <div className="mt-1 text-lg font-bold text-emerald-300">{befriendedCount} / {creatures.length}</div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <span>{customization.name}&apos;s Legend has been permanently archived.</span>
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
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-amber-400"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
