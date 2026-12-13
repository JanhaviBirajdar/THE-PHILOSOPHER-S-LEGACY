import React from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, X } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';

export const DialogueOverlay: React.FC = () => {
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const advanceDialogue = useGameStore((s) => s.advanceDialogue);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  if (!activeDialogue) return null;
  const node = activeDialogue.nodes[activeDialogue.currentNodeId];
  if (!node) return null;

  return (
    <div
      data-ui-interactive="true"
      className="pointer-events-auto fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl rounded-2xl border border-amber-400/45 bg-slate-950/92 p-5 shadow-2xl backdrop-blur-xl"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-4 w-4 text-amber-400" />
            <div>
              <h3 className="font-display text-base font-bold text-amber-200">{node.speaker}</h3>
              {node.speakerTitle && <p className="text-[11px] text-sky-300/80">{node.speakerTitle}</p>}
            </div>
          </div>
          <button
            onClick={closeDialogue}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-100">{node.text}</p>

        <div className="mt-4 flex flex-col gap-2">
          {node.choices && node.choices.length > 0 ? (
            node.choices.map((choice) => (
              <button
                key={choice.id}
                onClick={() => {
                  audioEngine.playUIClick();
                  advanceDialogue(choice.id);
                }}
                className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-left text-xs font-medium text-amber-100 transition hover:border-amber-400 hover:bg-amber-500/15"
              >
                &ldquo;{choice.label}&rdquo;
              </button>
            ))
          ) : (
            <div className="flex justify-end">
              <button
                onClick={() => {
                  audioEngine.playUIClick();
                  advanceDialogue();
                }}
                className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-amber-400"
              >
                {node.nextNodeId ? 'Continue' : 'Finish'}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
