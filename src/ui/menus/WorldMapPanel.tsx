import React from 'react';
import { motion } from 'framer-motion';
import { Lock, Map as MapIcon, Navigation, X } from 'lucide-react';
import { ZoneId } from '../../core/game-state/types';
import { useGameStore } from '../../core/game-state/useGameStore';

interface MapNode {
  id: ZoneId;
  name: string;
  chapter: string;
  description: string;
  spawn: [number, number, number];
  coords: { x: string; y: string };
}

const WORLD_NODES: MapNode[] = [
  {
    id: 'mysterious_home',
    name: 'Bramblewood Cottage',
    chapter: 'Chapter I',
    description: 'Your quiet childhood home where glowing anomalies and Envoy Aurelia first find you.',
    spawn: [0, 1.2, 6],
    coords: { x: '18%', y: '72%' },
  },
  {
    id: 'magical_market',
    name: 'Lanternwick Market',
    chapter: 'Chapter II',
    description: 'Bustling arcane shopping street housing Vespera\'s Fine Wands and the Sealed Archive Gate.',
    spawn: [0, 1.2, 18],
    coords: { x: '42%', y: '56%' },
  },
  {
    id: 'enchanted_train',
    name: 'Enchanted Express',
    chapter: 'Chapter III',
    description: 'Steam-powered rail journey winding through misty northern peaks.',
    spawn: [0, 1.2, 0],
    coords: { x: '58%', y: '42%' },
  },
  {
    id: 'astralwick_castle',
    name: 'Astralwick Castle',
    chapter: 'Chapters IV–VI',
    description: 'The towering academy hub of libraries, potion labs, and shifting stairways.',
    spawn: [0, 1.2, 0],
    coords: { x: '75%', y: '28%' },
  },
  {
    id: 'forbidden_forest',
    name: 'Whispering Woods',
    chapter: 'Chapter VII',
    description: 'Ancient luminous forest inhabited by wild magical creatures.',
    spawn: [0, 1.2, 0],
    coords: { x: '84%', y: '60%' },
  },
  {
    id: 'underground_chambers',
    name: 'Sunken Vaults',
    chapter: 'Chapters VIII–IX',
    description: 'Enchanted chessboard trials and the legendary Philosopher\'s Relic chamber.',
    spawn: [0, 1.2, 0],
    coords: { x: '74%', y: '78%' },
  },
];

export const WorldMapPanel: React.FC = () => {
  const currentZone = useGameStore((s) => s.currentZone);
  const unlockedZones = useGameStore((s) => s.unlockedZones);
  const transitionToZone = useGameStore((s) => s.transitionToZone);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-4xl rounded-2xl border border-amber-400/35 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <MapIcon className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-xl font-bold text-amber-100">Map of the Astralwick Realm</h2>
          </div>
          <button
            onClick={() => setActivePanel('none')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stylized Interactive Map Canvas */}
        <div className="relative mt-4 h-72 w-full overflow-hidden rounded-xl border border-amber-400/25 bg-[radial-gradient(circle_at_center,#1e293b_0%,#090e1a_100%)]">
          {/* Dashed Journey Path */}
          <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path
              d="M 18 72 L 42 56 L 58 42 L 75 28 L 84 60 L 74 78"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="0.6"
              strokeDasharray="2 2"
            />
          </svg>

          {WORLD_NODES.map((node) => {
            const isUnlocked = unlockedZones.includes(node.id);
            const isCurrent = currentZone === node.id;
            const playable = node.id === 'mysterious_home' || node.id === 'magical_market';

            return (
              <button
                key={node.id}
                disabled={!isUnlocked || !playable}
                onClick={() => {
                  if (isUnlocked && playable && !isCurrent) {
                    transitionToZone(node.id, node.spawn);
                  }
                }}
                style={{ left: node.coords.x, top: node.coords.y }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                    isCurrent
                      ? 'border-amber-300 bg-amber-500 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.75)]'
                      : isUnlocked
                        ? 'border-sky-300 bg-sky-500/25 text-sky-200 hover:scale-110'
                        : 'border-slate-700 bg-slate-900/90 text-slate-500'
                  }`}
                >
                  {isUnlocked ? <Navigation className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                </span>
                <span className="mt-1 whitespace-nowrap rounded bg-slate-950/90 px-2 py-0.5 text-[10px] font-semibold text-amber-100 border border-slate-800">
                  {node.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {WORLD_NODES.slice(0, 4).map((n) => {
            const unlocked = unlockedZones.includes(n.id);
            const isCurrent = currentZone === n.id;
            const playable = n.id === 'mysterious_home' || n.id === 'magical_market';
            return (
              <div
                key={n.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3"
              >
                <div className="pr-3">
                  <div className="text-xs font-bold text-amber-200">
                    {n.name} <span className="text-[10px] font-normal text-slate-400">({n.chapter})</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{n.description}</div>
                </div>
                {unlocked && playable && !isCurrent ? (
                  <button
                    onClick={() => transitionToZone(n.id, n.spawn)}
                    className="shrink-0 rounded-lg bg-sky-500/20 border border-sky-400/50 px-3 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/35"
                  >
                    Fast Travel
                  </button>
                ) : (
                  <span className="shrink-0 text-[10px] uppercase text-slate-500">
                    {isCurrent ? 'Here' : unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
