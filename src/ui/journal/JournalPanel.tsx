import React from 'react';
import { motion } from 'framer-motion';
import { BookMarked, CheckCircle2, Circle, Lock, X } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';

export const JournalPanel: React.FC = () => {
  const quests = useGameStore((s) => s.quests);
  const creatures = useGameStore((s) => s.creatures);
  const npcAffinity = useGameStore((s) => s.npcAffinity);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel flex max-h-[86vh] w-full max-w-3xl flex-col rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3.5">
          <div className="flex items-center gap-2.5">
            <BookMarked className="h-5 w-5 text-[#c9a155]" />
            <h2 className="font-display text-xl font-bold tracking-wider text-[#e8d5a8]">Chronicle &amp; Field Journal</h2>
          </div>
          <button onClick={() => setActivePanel('none')} className="rounded p-1.5 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 overflow-y-auto pr-1">
          {quests.map((q) => (
            <div
              key={q.id}
              className={`rounded border p-4 ${
                q.status === 'completed'
                  ? 'border-[#4d8c5a]/45 bg-[#131d16]/70'
                  : q.status === 'active'
                    ? 'border-[#c9a155]/55 bg-[#1b1713]/90'
                    : 'border-[#3a3126] bg-[#120f0d]/55 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-[#8c6d32]/40 bg-[#120f0c] px-2 py-0.5 font-display text-[10px] font-bold uppercase text-[#d3b06b]">
                    {q.isSideQuest ? 'Side Chronicle' : `Chapter ${q.chapter}`}
                  </span>
                  <h3 className="font-display text-sm font-bold text-[#f0e2c3]">{q.title}</h3>
                </div>
                <span className="flex items-center gap-1 font-display text-[10px] font-semibold uppercase tracking-wider">
                  {q.status === 'completed' && <span className="text-[#7fb88c]">Fulfilled</span>}
                  {q.status === 'active' && <span className="text-[#d3b06b]">Active</span>}
                  {q.status === 'locked' && (
                    <span className="flex items-center gap-1 text-[#7d705c]">
                      <Lock className="h-3 w-3" /> Unwritten
                    </span>
                  )}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-[#d6c8ad]">{q.description}</p>
              {q.hint && q.status === 'active' && (
                <p className="mt-1 text-xs italic text-[#b9934c]">Note: {q.hint}</p>
              )}
              <ul className="mt-2.5 space-y-1">
                {q.objectives.map((o) => (
                  <li key={o.id} className="flex items-center gap-2 text-xs">
                    {o.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#7fb88c]" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-[#8c6d32]" />
                    )}
                    <span className={o.completed ? 'text-[#7d705c] line-through' : 'text-[#ece2cc]'}>
                      {o.description}
                      {o.targetCount !== undefined && ` (${o.currentCount ?? 0}/${o.targetCount})`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="parchment-card rounded p-4">
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-[#d3b06b]">
              Bestiary &amp; Magical Creatures
            </h4>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {creatures.map((cr) => (
                <div key={cr.id} className="rounded border border-[#4a3e30] bg-[#120f0c]/85 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-semibold text-[#e8d5a8]">
                      {cr.discovered ? cr.name : 'Unknown Creature'}
                    </span>
                    <span className={`text-[10px] italic ${cr.befriended ? 'text-[#7fb88c]' : 'text-[#7d705c]'}`}>
                      {cr.befriended ? 'Befriended' : cr.discovered ? 'Observed' : 'Unseen'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs italic text-[#b4a487]">
                    {cr.discovered ? cr.description : `Explore ${cr.habitat} to encounter this creature.`}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="parchment-card rounded p-4">
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-[#d3b06b]">Acquaintances</h4>
            <div className="mt-2 flex flex-wrap gap-3 text-xs italic text-[#d6c8ad]">
              <span>Envoy Aurelia: +{npcAffinity.aurelia ?? 0}</span>
              <span>•</span>
              <span>Alden Vespera: +{npcAffinity.vespera ?? 0}</span>
              <span>•</span>
              <span>Caelum Voss: +{npcAffinity.caelum ?? 0}</span>
              <span>•</span>
              <span>Mira Linwood: +{npcAffinity.mira ?? 0}</span>
              <span>•</span>
              <span>Headmistress Corvus: +{npcAffinity.corvus ?? 0}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
