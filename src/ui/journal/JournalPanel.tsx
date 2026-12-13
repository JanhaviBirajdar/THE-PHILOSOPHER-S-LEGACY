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
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex max-h-[86vh] w-full max-w-3xl flex-col rounded-2xl border border-amber-400/35 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <BookMarked className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-xl font-bold text-amber-100">Chronicle &amp; Quest Journal</h2>
          </div>
          <button
            onClick={() => setActivePanel('none')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 overflow-y-auto pr-1">
          {quests.map((q) => (
            <div
              key={q.id}
              className={`rounded-xl border p-4 ${
                q.status === 'completed'
                  ? 'border-emerald-500/35 bg-emerald-950/20'
                  : q.status === 'active'
                    ? 'border-amber-400/45 bg-slate-950/80'
                    : 'border-slate-800 bg-slate-950/40 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    {q.isSideQuest ? 'Side Quest' : `Chapter ${q.chapter}`}
                  </span>
                  <h3 className="font-display text-sm font-bold text-amber-100">{q.title}</h3>
                </div>
                <span className="flex items-center gap-1 text-[11px] font-semibold uppercase">
                  {q.status === 'completed' && <span className="text-emerald-400">Completed</span>}
                  {q.status === 'active' && <span className="text-amber-300">Active</span>}
                  {q.status === 'locked' && (
                    <span className="flex items-center gap-1 text-slate-500">
                      <Lock className="h-3 w-3" /> Upcoming
                    </span>
                  )}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-300">{q.description}</p>
              {q.hint && q.status === 'active' && (
                <p className="mt-1 text-[11px] italic text-sky-300/85">Hint: {q.hint}</p>
              )}
              <ul className="mt-2.5 space-y-1">
                {q.objectives.map((o) => (
                  <li key={o.id} className="flex items-center gap-2 text-xs">
                    {o.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span className={o.completed ? 'text-slate-400 line-through' : 'text-slate-200'}>
                      {o.description}
                      {o.targetCount !== undefined && ` (${o.currentCount ?? 0}/${o.targetCount})`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Creatures Compendium */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Magical Creatures Field Guide</h4>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {creatures.map((cr) => (
                <div key={cr.id} className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-100">{cr.discovered ? cr.name : 'Undiscovered Species'}</span>
                    <span className={`text-[10px] ${cr.befriended ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {cr.befriended ? 'Befriended' : cr.discovered ? 'Observed' : '???'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {cr.discovered ? cr.description : `Explore ${cr.habitat} to encounter this creature.`}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Relationships summary */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">Character Bonds</h4>
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-300">
              <span>Envoy Aurelia: +{npcAffinity.aurelia ?? 0}</span>
              <span>•</span>
              <span>Master Vespera: +{npcAffinity.vespera ?? 0}</span>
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
