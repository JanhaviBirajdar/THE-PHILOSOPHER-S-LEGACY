import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FastForward } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';

export const CinematicOverlay: React.FC = () => {
  const cinematic = useGameStore((s) => s.cinematic);
  const endCinematic = useGameStore((s) => s.endCinematic);

  useEffect(() => {
    if (!cinematic?.active || !cinematic.duration) return;
    const timer = window.setTimeout(() => {
      endCinematic();
    }, cinematic.duration * 1000);
    return () => window.clearTimeout(timer);
  }, [cinematic, endCinematic]);

  return (
    <AnimatePresence>
      {cinematic?.active && (
        <motion.div
          data-ui-interactive="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-auto fixed inset-0 z-30 flex flex-col justify-between"
        >
          <div className="flex h-16 items-center justify-between bg-[#070609]/95 px-6 border-b border-[#8c6d32]/25">
            <span className="font-display text-[11px] font-semibold uppercase tracking-[0.35em] text-[#c9a155]">
              Chapter Chronicle
            </span>
            <button
              onClick={endCinematic}
              className="flex items-center gap-1.5 rounded border border-[#5c4c38] px-3 py-1 text-xs text-[#cbbba0] hover:border-[#d3b06b] hover:text-[#f4e7c8]"
            >
              <span>Skip</span>
              <FastForward className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="bg-gradient-to-t from-[#070609] via-[#070609]/92 to-transparent px-6 pt-12 pb-9 text-center">
            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-display text-2xl font-bold tracking-widest text-[#e8d5a8] sm:text-4xl"
            >
              {cinematic.title}
            </motion.h2>
            <p className="mx-auto mt-2 max-w-xl text-base italic text-[#cbbba0]">{cinematic.subtitle}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
