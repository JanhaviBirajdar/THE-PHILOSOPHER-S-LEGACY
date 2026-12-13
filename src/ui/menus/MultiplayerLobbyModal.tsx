import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Crown, Users, Wifi, X } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';
import { CoopPlayerSnapshot, multiplayerService } from '../../multiplayer/rooms/MultiplayerService';
import { isSupabaseConfigured } from '../../services/supabaseClient';

type ChessCell = { piece: string; owner: 1 | 2 } | null;

function createMiniChessBoard(): ChessCell[][] {
  return [
    [{ piece: 'R', owner: 2 }, { piece: 'N', owner: 2 }, { piece: 'Q', owner: 2 }, { piece: 'K', owner: 2 }, { piece: 'R', owner: 2 }],
    [{ piece: 'P', owner: 2 }, { piece: 'P', owner: 2 }, { piece: 'P', owner: 2 }, { piece: 'P', owner: 2 }, { piece: 'P', owner: 2 }],
    [null, null, null, null, null],
    [{ piece: 'P', owner: 1 }, { piece: 'P', owner: 1 }, { piece: 'P', owner: 1 }, { piece: 'P', owner: 1 }, { piece: 'P', owner: 1 }],
    [{ piece: 'R', owner: 1 }, { piece: 'N', owner: 1 }, { piece: 'Q', owner: 1 }, { piece: 'K', owner: 1 }, { piece: 'R', owner: 1 }],
  ];
}

export const MultiplayerLobbyModal: React.FC = () => {
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const customization = useGameStore((s) => s.customization);
  const equippedWandId = useGameStore((s) => s.equippedWandId);

  const [tab, setTab] = useState<'online' | 'local_chess'>('online');
  const [roomCode, setRoomCode] = useState('');
  const [joinedCode, setJoinedCode] = useState<string | null>(null);
  const [modeLabel, setModeLabel] = useState<string>('');
  const [peers, setPeers] = useState<Record<string, CoopPlayerSnapshot>>({});
  const [copied, setCopied] = useState(false);

  const [board, setBoard] = useState<ChessCell[][]>(createMiniChessBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [winner, setWinner] = useState<number | null>(null);

  const handleHostOrJoin = async (codeToUse: string) => {
    const clean = codeToUse.trim().toUpperCase() || multiplayerService.generateRoomCode();
    const res = await multiplayerService.joinRoom(
      clean,
      {
        playerId: `wiz_${Math.random().toString(36).slice(2, 8)}`,
        name: customization.name,
        position: [0, 1, 6],
        yaw: 0,
        animState: 'idle',
        equippedWandId,
      },
      (updated) => setPeers((prev) => ({ ...prev, ...updated })),
      () => {}
    );
    setJoinedCode(clean);
    setRoomCode(clean);
    setModeLabel(
      res.mode === 'supabase_realtime'
        ? 'Connected via Supabase Realtime'
        : 'Local Demonstration Mode (Configure Supabase env vars for online play)'
    );
  };

  const handleCellClick = (r: number, c: number) => {
    if (winner) return;
    const cell = board[r][c];
    if (!selectedCell) {
      if (cell && cell.owner === turn) setSelectedCell([r, c]);
      return;
    }

    const [sr, sc] = selectedCell;
    if (sr === r && sc === c) {
      setSelectedCell(null);
      return;
    }

    const moving = board[sr][sc];
    if (!moving) return;

    const dr = Math.abs(r - sr);
    const dc = Math.abs(c - sc);
    if (dr <= 2 && dc <= 2 && (!cell || cell.owner !== turn)) {
      const next = board.map((row) => [...row]);
      if (cell?.piece === 'K') setWinner(turn);
      next[r][c] = moving;
      next[sr][sc] = null;
      setBoard(next);
      setSelectedCell(null);
      setTurn(turn === 1 ? 2 : 1);
    } else {
      setSelectedCell(cell && cell.owner === turn ? [r, c] : null);
    }
  };

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-xl rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3.5">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#c9a155]" />
            <h2 className="font-display text-lg font-bold tracking-wider text-[#e8d5a8]">Multiplayer &amp; Wizard&apos;s Chess</h2>
          </div>
          <button onClick={() => setActivePanel('none')} className="rounded p-1 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => setTab('online')}
            className={`flex-1 rounded border py-2 font-display text-xs font-bold uppercase ${
              tab === 'online'
                ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                : 'border-[#4a3e30] bg-[#14110e] text-[#8e826f]'
            }`}
          >
            Online Co-op Room
          </button>
          <button
            onClick={() => setTab('local_chess')}
            className={`flex-1 rounded border py-2 font-display text-xs font-bold uppercase ${
              tab === 'local_chess'
                ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                : 'border-[#4a3e30] bg-[#14110e] text-[#8e826f]'
            }`}
          >
            Same-Device Chess
          </button>
        </div>

        {tab === 'online' ? (
          <div className="mt-4 space-y-4 text-xs">
            <div className="parchment-card rounded p-4">
              <div className="flex items-center justify-between">
                <span className="font-display font-semibold text-[#ece2cc]">Supabase Realtime Status</span>
                <span className={`flex items-center gap-1 italic ${isSupabaseConfigured ? 'text-[#7fb88c]' : 'text-[#d3b06b]'}`}>
                  <Wifi className="h-3.5 w-3.5" />
                  {isSupabaseConfigured ? 'Connected' : 'Local Demo Mode'}
                </span>
              </div>
              <p className="mt-1.5 text-xs italic text-[#b4a487]">
                Generate a 6-character room code to invite a friend for shared quests and puzzle actions.
              </p>

              <div className="mt-3 flex gap-2">
                <input
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  maxLength={6}
                  placeholder="6-char code (e.g. 7K2M9P)"
                  className="flex-1 rounded border border-[#5c4c38] bg-[#120f0c] px-3 py-2 text-[#f0e2c3] uppercase outline-none focus:border-[#d3b06b]"
                />
                <button
                  onClick={() => handleHostOrJoin(roomCode)}
                  className="rounded border border-[#8c6d32] bg-[#241e18] px-4 py-2 font-display font-bold text-[#e8d5a8] hover:border-[#d3b06b]"
                >
                  Join
                </button>
                <button
                  onClick={() => handleHostOrJoin(multiplayerService.generateRoomCode())}
                  className="brass-btn rounded px-4 py-2 font-display font-bold"
                >
                  Create
                </button>
              </div>
            </div>

            {joinedCode && (
              <div className="rounded border border-[#4d8c5a]/50 bg-[#131d16]/70 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display text-[10px] uppercase tracking-wider text-[#7fb88c]">Active Room</div>
                    <div className="font-display text-xl font-bold text-[#f0e2c3]">{joinedCode}</div>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(joinedCode);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="flex items-center gap-1 rounded border border-[#4d8c5a]/50 px-3 py-1.5 text-[#b7dfc0]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                </div>
                <p className="mt-2 text-xs italic text-[#cbbba0]">{modeLabel}</p>
                <div className="mt-2 text-xs text-[#9f927d]">
                  Connected Wizards: {Object.keys(peers).length + 1} (You: {customization.name})
                </div>
                <button
                  onClick={() => {
                    multiplayerService.leaveRoom();
                    setJoinedCode(null);
                  }}
                  className="mt-3 rounded border border-[#7f2b2b] px-3 py-1 text-xs text-[#e6b8b8] hover:bg-[#3a1a1c]"
                >
                  Leave Room
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center">
            <div className="mb-3 flex w-full items-center justify-between text-xs">
              <span className="font-display font-semibold text-[#e8d5a8]">
                {winner ? (
                  <span className="flex items-center gap-1 text-[#7fb88c]">
                    <Crown className="h-4 w-4" /> Player {winner} Wins!
                  </span>
                ) : (
                  `Turn: Player ${turn} (${turn === 1 ? 'Alabaster' : 'Obsidian'})`
                )}
              </span>
              <button
                onClick={() => {
                  setBoard(createMiniChessBoard());
                  setTurn(1);
                  setWinner(null);
                  setSelectedCell(null);
                }}
                className="rounded border border-[#4a3e30] px-2.5 py-1 text-xs text-[#cbbba0] hover:border-[#c9a155]"
              >
                Rematch
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1 rounded border border-[#8c6d32]/45 bg-[#110f0d] p-2">
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const dark = (r + c) % 2 === 1;
                  const isSel = selectedCell?.[0] === r && selectedCell?.[1] === c;
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      className={`flex h-12 w-12 items-center justify-center rounded-sm font-display text-sm font-bold transition ${
                        isSel
                          ? 'ring-2 ring-[#e2c27d] bg-[#c9a155]/30'
                          : dark
                            ? 'bg-[#211d19] hover:bg-[#2f2923]'
                            : 'bg-[#3c342b] hover:bg-[#4c4237]'
                      }`}
                    >
                      {cell && (
                        <span className={cell.owner === 1 ? 'text-[#f0e2c3]' : 'text-[#b54c5a]'}>
                          {cell.piece}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <p className="mt-2.5 text-xs italic text-[#9f927d]">
              Select a piece of your order and move up to 2 tiles to capture the rival King (K).
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
};
