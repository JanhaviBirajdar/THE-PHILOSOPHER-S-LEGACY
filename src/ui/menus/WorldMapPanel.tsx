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
    name: 'Bramblewood Manor',
    chapter: 'Chapter I',
    description: 'Moonlit Victorian cottage where arcane omens and Envoy Aurelia appear.',
    spawn: [0, 1.2, 6],
    coords: { x: '18%', y: '72%' },
  },
  {
    id: 'magical_market',
    name: 'Lanternwick Market',
    chapter: 'Chapter II',
    description: 'Cobbled Victorian lane housing Vespera\'s Fine Wands and the Archive Gatehouse.',
    spawn: [0, 1.2, 18],
    coords: { x: '42%', y: '56%' },
  },
  {
    id: 'enchanted_train',
    name: 'Enchanted Express',
    chapter: 'Chapter III',
    description: 'Vintage steam express crossing northern alpine passes.',
    spawn: [0, 1.5, 16],
    coords: { x: '58%', y: '42%' },
  },
  {
    id: 'astralwick_castle',
    name: 'Astralwick Castle',
    chapter: 'Chapters IV–V',
    description: 'Gothic castle hub with the Great Hall, Ancient Library, Potion Lab & Sky Grounds.',
    spawn: [0, 1.2, 18],
    coords: { x: '75%', y: '28%' },
  },
  {
    id: 'forbidden_forest',
    name: 'Whispering Woods',
    chapter: 'Chapter VI',
    description: 'Misty woodland guarded by ancient pines and nocturnal creatures.',
    spawn: [0, 1.2, 20],
    coords: { x: '84%', y: '60%' },
  },
  {
    id: 'underground_chambers',
    name: 'Sunken Chambers',
    chapter: 'Chapters VII–VIII',
    description: 'Ancient stone vaults, Giant Chessboard, and the Mirror Sanctum.',
    spawn: [0, 1.2, 26],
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
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-4xl rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3.5">
          <div className="flex items-center gap-2.5">
            <MapIcon className="h-5 w-5 text-[#c9a155]" />
            <h2 className="font-display text-xl font-bold tracking-wider text-[#e8d5a8]">Cartographer&apos;s Parchment</h2>
          </div>
          <button onClick={() => setActivePanel('none')} className="rounded p-1.5 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mt-4 h-72 w-full overflow-hidden rounded border border-[#8c6d32]/40 bg-[radial-gradient(circle_at_center,#241e18_0%,#110e0c_100%)]">
          <svg className="absolute inset-0 h-full w-full opacity-45" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path
              d="M 18 72 L 42 56 L 58 42 L 75 28 L 84 60 L 74 78"
              fill="none"
              stroke="#c9a155"
              strokeWidth="0.65"
              strokeDasharray="2 2"
            />
          </svg>

          {WORLD_NODES.map((node) => {
            const isUnlocked = unlockedZones.includes(node.id);
            const isCurrent = currentZone === node.id;

            return (
              <button
                key={node.id}
                disabled={!isUnlocked}
                onClick={() => {
                  if (isUnlocked && !isCurrent) {
                    transitionToZone(node.id, node.spawn);
                  }
                }}
                style={{ left: node.coords.x, top: node.coords.y }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                    isCurrent
                      ? 'border-[#f4e7c8] bg-[#c9a155] text-[#120f0c] shadow-[0_0_16px_rgba(201,161,85,0.6)]'
                      : isUnlocked
                        ? 'border-[#c9a155] bg-[#241e18] text-[#e8d5a8] hover:scale-110'
                        : 'border-[#3a3126] bg-[#14110e] text-[#695d4c]'
                  }`}
                >
                  {isUnlocked ? <Navigation className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                </span>
                <span className="mt-1 whitespace-nowrap rounded border border-[#5c4c38] bg-[#120f0c]/95 px-2 py-0.5 font-display text-[10px] text-[#e8d5a8]">
                  {node.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {WORLD_NODES.map((n) => {
            const unlocked = unlockedZones.includes(n.id);
            const isCurrent = currentZone === n.id;
            return (
              <div key={n.id} className="parchment-card flex items-center justify-between rounded p-3">
                <div className="pr-3">
                  <div className="font-display text-xs font-bold text-[#e8d5a8]">
                    {n.name} <span className="font-editorial text-[11px] italic font-normal text-[#a8987c]">({n.chapter})</span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#b4a487]">{n.description}</div>
                </div>
                {unlocked && !isCurrent ? (
                  <button
                    onClick={() => transitionToZone(n.id, n.spawn)}
                    className="brass-btn shrink-0 rounded px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider"
                  >
                    Travel
                  </button>
                ) : (
                  <span className="shrink-0 font-display text-[10px] uppercase text-[#7d705c]">
                    {isCurrent ? 'Present' : 'Sealed'}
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
