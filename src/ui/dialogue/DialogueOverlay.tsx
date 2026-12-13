import React from 'react';
import { motion } from 'framer-motion';
import { Feather, X } from 'lucide-react';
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
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="parchment-panel w-full max-w-2xl rounded-lg p-6"
      >
        <div className="flex items-start justify-between border-b border-[#8c6d32]/30 pb-2.5">
          <div className="flex items-center gap-2.5">
            <Feather className="h-4 w-4 text-[#c9a155]" />
            <div>
              <h3 className="font-display text-base font-bold tracking-wider text-[#e8d5a8]">{node.speaker}</h3>
              {node.speakerTitle && <p className="text-xs italic text-[#b6a27e]">{node.speakerTitle}</p>}
            </div>
          </div>
          <button onClick={closeDialogue} className="rounded p-1 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3.5 text-base leading-relaxed text-[#ece2cc]">{node.text}</p>

        <div className="mt-4 flex flex-col gap-2">
          {node.choices && node.choices.length > 0 ? (
            node.choices.map((choice) => (
              <button
                key={choice.id}
                onClick={() => {
                  audioEngine.playUIClick();
                  advanceDialogue(choice.id);
                }}
                className="parchment-card rounded px-4 py-2.5 text-left text-sm italic text-[#e8d5a8] transition hover:border-[#d3b06b] hover:bg-[#c9a155]/15"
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
                className="brass-btn rounded px-5 py-2 font-display text-xs font-bold uppercase tracking-widest"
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
