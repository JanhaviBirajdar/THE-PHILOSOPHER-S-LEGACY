import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, RotateCcw, Swords, X } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';

type Cell = { piece: 'K' | 'Q' | 'R' | 'N' | 'P'; owner: 'player' | 'sentinel' } | null;

function initialChamberBoard(): Cell[][] {
  return [
    [null, null, { piece: 'K', owner: 'sentinel' }, null, { piece: 'R', owner: 'sentinel' }],
    [null, { piece: 'P', owner: 'sentinel' }, { piece: 'P', owner: 'sentinel' }, null, null],
    [null, null, null, null, null],
    [null, { piece: 'P', owner: 'player' }, null, { piece: 'P', owner: 'player' }, null],
    [{ piece: 'R', owner: 'player' }, null, { piece: 'K', owner: 'player' }, { piece: 'Q', owner: 'player' }, null],
  ];
}

export const ChamberChessModal: React.FC = () => {
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const setStoryFlag = useGameStore((s) => s.setStoryFlag);
  const completeQuestObjective = useGameStore((s) => s.completeQuestObjective);
  const discoverCreature = useGameStore((s) => s.discoverCreature);
  const pushToast = useGameStore((s) => s.pushToast);

  const [board, setBoard] = useState<Cell[][]>(initialChamberBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [won, setWon] = useState(false);

  const handleCell = (r: number, c: number) => {
    if (won) return;
    const cell = board[r][c];
    if (!selected) {
      if (cell?.owner === 'player') setSelected([r, c]);
      return;
    }

    const [sr, sc] = selected;
    if (sr === r && sc === c) {
      setSelected(null);
      return;
    }

    const mover = board[sr][sc];
    if (!mover) return;

    const dr = Math.abs(r - sr);
    const dc = Math.abs(c - sc);
    const maxStep = mover.piece === 'Q' || mover.piece === 'R' ? 4 : 2;

    if (dr <= maxStep && dc <= maxStep && cell?.owner !== 'player') {
      const next = board.map((row) => [...row]);
      const capturedKing = cell?.owner === 'sentinel' && cell.piece === 'K';
      next[r][c] = mover;
      next[sr][sc] = null;

      if (capturedKing) {
        setBoard(next);
        setSelected(null);
        setWon(true);
        audioEngine.playDoorUnlock();
        setStoryFlag('chamber_chess_won', true);
        discoverCreature('gargoyle_hatchling');
        completeQuestObjective('q_ch7_chambers', 'obj_chamber_chess');
        pushToast('Checkmate!', 'The Stone Chessmen bow and unseal the Sanctum Stairway!', 'quest');
        return;
      }

      outer: for (let ar = 0; ar < 5; ar++) {
        for (let ac = 0; ac < 5; ac++) {
          const sPiece = next[ar][ac];
          if (sPiece?.owner === 'sentinel' && sPiece.piece !== 'K') {
            const nr = Math.min(4, ar + 1);
            if (!next[nr][ac]) {
              next[nr][ac] = sPiece;
              next[ar][ac] = null;
              break outer;
            }
          }
        }
      }

      audioEngine.playUIClick();
      setBoard(next);
      setSelected(null);
    } else {
      setSelected(cell?.owner === 'player' ? [r, c] : null);
    }
  };

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-md rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3">
          <div className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-[#c9a155]" />
            <h2 className="font-display text-lg font-bold text-[#e8d5a8]">Wizard&apos;s Chess Chamber</h2>
          </div>
          <button onClick={() => setActivePanel('none')} className="rounded p-1 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2.5 text-sm italic text-[#cbbba0]">
          Command the <strong className="text-[#e2c27d]">Alabaster Pieces</strong>. Capture the Obsidian King (<strong>K</strong>) to pass!
        </p>

        <div className="mt-4 flex justify-center">
          <div className="grid grid-cols-5 gap-1.5 rounded border border-[#8c6d32]/45 bg-[#110f0d] p-2.5">
            {board.map((row, r) =>
              row.map((cell, c) => {
                const dark = (r + c) % 2 === 1;
                const isSel = selected?.[0] === r && selected?.[1] === c;
                return (
                  <button
                    key={`${r}-${c}`}
                    onClick={() => handleCell(r, c)}
                    className={`flex h-12 w-12 items-center justify-center rounded-sm font-display text-base font-bold transition ${
                      isSel
                        ? 'ring-2 ring-[#e2c27d] bg-[#c9a155]/30'
                        : dark
                          ? 'bg-[#211d19] hover:bg-[#2f2923]'
                          : 'bg-[#3c342b] hover:bg-[#4c4237]'
                    }`}
                  >
                    {cell && (
                      <span className={cell.owner === 'player' ? 'text-[#f0e2c3]' : 'text-[#b54c5a]'}>
                        {cell.piece}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          {won ? (
            <div className="flex items-center gap-2 text-xs font-bold text-[#7fb88c]">
              <Crown className="h-4 w-4" />
              <span>Victory! The Chess Gate is Open.</span>
            </div>
          ) : (
            <button
              onClick={() => {
                setBoard(initialChamberBoard());
                setSelected(null);
              }}
              className="flex items-center gap-1.5 rounded border border-[#4a3e30] px-3 py-1.5 text-xs text-[#cbbba0] hover:border-[#c9a155]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Board</span>
            </button>
          )}
          <button
            onClick={() => setActivePanel('none')}
            className="brass-btn rounded px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider"
          >
            {won ? 'Proceed' : 'Close'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
