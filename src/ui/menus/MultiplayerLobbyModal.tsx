import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Crown, Users, Wifi, X } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';
import { CoopPlayerSnapshot, multiplayerService } from '../../multiplayer/rooms/MultiplayerService';
import { isSupabaseConfigured } from '../../services/supabaseClient';

type ChessCell = { piece: string; owner: 1 | 2 } | null;

function createMiniChessBoard(): ChessCell[][] {
  return [
    [
      { piece: 'R', owner: 2 },
      { piece: 'N', owner: 2 },
      { piece: 'Q', owner: 2 },
      { piece: 'K', owner: 2 },
      { piece: 'R', owner: 2 },
    ],
    [
      { piece: 'P', owner: 2 },
      { piece: 'P', owner: 2 },
      { piece: 'P', owner: 2 },
      { piece: 'P', owner: 2 },
      { piece: 'P', owner: 2 },
    ],
    [null, null, null, null, null],
    [
      { piece: 'P', owner: 1 },
      { piece: 'P', owner: 1 },
      { piece: 'P', owner: 1 },
      { piece: 'P', owner: 1 },
      { piece: 'P', owner: 1 },
    ],
    [
      { piece: 'R', owner: 1 },
      { piece: 'N', owner: 1 },
      { piece: 'Q', owner: 1 },
      { piece: 'K', owner: 1 },
      { piece: 'R', owner: 1 },
    ],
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

  // Local 2-Player Enchanted Chess state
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
        : 'Local Sandbox Session (Add Supabase env vars for cross-device sync)'
    );
  };

  const handleCellClick = (r: number, c: number) => {
    if (winner) return;
    const cell = board[r][c];
    if (!selectedCell) {
      if (cell && cell.owner === turn) {
        setSelectedCell([r, c]);
      }
      return;
    }

    const [sr, sc] = selectedCell;
    if (sr === r && sc === c) {
      setSelectedCell(null);
      return;
    }

    const moving = board[sr][sc];
    if (!moving) return;

    // Simple 1-2 square tactical enchanted chess step or capture
    const dr = Math.abs(r - sr);
    const dc = Math.abs(c - sc);
    if (dr <= 2 && dc <= 2 && (!cell || cell.owner !== turn)) {
      const next = board.map((row) => [...row]);
      if (cell?.piece === 'K') {
        setWinner(turn);
      }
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl rounded-2xl border border-amber-400/40 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-300" />
            <h2 className="font-display text-lg font-bold text-amber-100">Multiplayer &amp; Enchanted Chess</h2>
          </div>
          <button
            onClick={() => setActivePanel('none')}
            className="rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => setTab('online')}
            className={`flex-1 rounded-lg border py-2 text-xs font-bold uppercase ${
              tab === 'online'
                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                : 'border-slate-800 bg-slate-950/60 text-slate-400'
            }`}
          >
            Online Co-op Room
          </button>
          <button
            onClick={() => setTab('local_chess')}
            className={`flex-1 rounded-lg border py-2 text-xs font-bold uppercase ${
              tab === 'local_chess'
                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                : 'border-slate-800 bg-slate-950/60 text-slate-400'
            }`}
          >
            Local 2P Enchanted Chess
          </button>
        </div>

        {tab === 'online' ? (
          <div className="mt-4 space-y-4 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">Supabase Realtime Status</span>
                <span className={`flex items-center gap-1 ${isSupabaseConfigured ? 'text-emerald-400' : 'text-amber-300'}`}>
                  <Wifi className="h-3.5 w-3.5" />
                  {isSupabaseConfigured ? 'Configured' : 'Offline Fallback'}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Create a room code to invite a friend for synchronized quests &amp; puzzle actions, or join an existing code.
              </p>

              <div className="mt-3 flex gap-2">
                <input
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  maxLength={6}
                  placeholder="6-char room code (e.g. 7K2M9P)"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-amber-100 uppercase outline-none focus:border-amber-400"
                />
                <button
                  onClick={() => handleHostOrJoin(roomCode)}
                  className="rounded-lg bg-sky-500 px-4 py-2 font-bold text-slate-950 hover:bg-sky-400"
                >
                  Join
                </button>
                <button
                  onClick={() => handleHostOrJoin(multiplayerService.generateRoomCode())}
                  className="rounded-lg bg-amber-500 px-4 py-2 font-bold text-slate-950 hover:bg-amber-400"
                >
                  Create
                </button>
              </div>
            </div>

            {joinedCode && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-emerald-300">Active Room</div>
                    <div className="font-display text-xl font-bold text-white">{joinedCode}</div>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(joinedCode);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="flex items-center gap-1 rounded-lg border border-emerald-400/40 px-3 py-1.5 text-emerald-200 hover:bg-emerald-500/20"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-slate-300">{modeLabel}</p>
                <div className="mt-2 text-[11px] text-slate-400">
                  Connected Peers: {Object.keys(peers).length + 1} (You: {customization.name})
                </div>
                <button
                  onClick={() => {
                    multiplayerService.leaveRoom();
                    setJoinedCode(null);
                  }}
                  className="mt-3 rounded-lg border border-rose-500/40 px-3 py-1 text-[11px] text-rose-200 hover:bg-rose-950/50"
                >
                  Leave Room
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center">
            <div className="mb-3 flex w-full items-center justify-between text-xs">
              <span className="font-semibold text-amber-200">
                {winner ? (
                  <span className="flex items-center gap-1 text-emerald-300">
                    <Crown className="h-4 w-4" /> Player {winner} Wins the Trial!
                  </span>
                ) : (
                  `Turn: Player ${turn} (${turn === 1 ? 'Gold Order' : 'Azure Order'})`
                )}
              </span>
              <button
                onClick={() => {
                  setBoard(createMiniChessBoard());
                  setTurn(1);
                  setWinner(null);
                  setSelectedCell(null);
                }}
                className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:border-amber-400"
              >
                Rematch
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1 rounded-xl border border-amber-400/35 bg-slate-950 p-2">
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const dark = (r + c) % 2 === 1;
                  const isSel = selectedCell?.[0] === r && selectedCell?.[1] === c;
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      className={`flex h-12 w-12 items-center justify-center rounded-lg font-display text-sm font-bold transition ${
                        isSel
                          ? 'ring-2 ring-amber-300 bg-amber-500/30'
                          : dark
                            ? 'bg-slate-800 hover:bg-slate-700'
                            : 'bg-slate-700/50 hover:bg-slate-600/60'
                      }`}
                    >
                      {cell && (
                        <span className={cell.owner === 1 ? 'text-amber-300' : 'text-sky-300'}>
                          {cell.piece}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <p className="mt-2.5 text-[11px] text-slate-400">
              Select any piece of your color and move up to 2 tiles to capture the rival King (K).
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
};
