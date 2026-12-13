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
          {/* Top Letterbox */}
          <div className="flex h-16 items-center justify-between bg-slate-950/95 px-6">
            <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-400/80">
              Story Cinematic
            </span>
            <button
              onClick={endCinematic}
              className="flex items-center gap-1.5 rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-amber-400 hover:text-amber-200"
            >
              <span>Skip</span>
              <FastForward className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Bottom Letterbox Caption */}
          <div className="bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-6 pt-10 pb-8 text-center">
            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-display text-2xl font-bold tracking-wider text-amber-200 sm:text-3xl"
            >
              {cinematic.title}
            </motion.h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">{cinematic.subtitle}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
