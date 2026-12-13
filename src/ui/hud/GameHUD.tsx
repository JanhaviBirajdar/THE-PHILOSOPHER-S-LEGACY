import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Backpack,
  BookMarked,
  CheckCircle2,
  Circle,
  Compass,
  Map as MapIcon,
  Maximize2,
  Pause,
  Shield,
  Sparkles,
  Wand2,
  Wind,
} from 'lucide-react';
import { SPELL_CATALOG, WAND_CATALOG, useGameStore } from '../../core/game-state/useGameStore';
import { SPELL_ORDER } from '../../core/engine/InputManager';
import { MobileControls } from './MobileControls';

const MiniMap: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const telemetry = useGameStore((s) => s.playerTelemetry);
  const currentZone = useGameStore((s) => s.currentZone);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#0c1324';
    ctx.fillRect(0, 0, w, h);

    const scale = 2.1;
    const cx = w / 2;
    const cz = h / 2;

    const toMap = (wx: number, wz: number) => ({
      x: cx + wx * scale,
      y: cz + wz * scale,
    });

    // Zone paths
    ctx.fillStyle = '#334155';
    if (currentZone === 'mysterious_home') {
      ctx.fillRect(cx - 5, cz - 42, 10, 74);
      // Cottage
      ctx.fillStyle = '#92400e';
      const cot = toMap(0, 11.5);
      ctx.fillRect(cot.x - 10, cot.y - 7, 20, 14);
      // Waygate
      ctx.fillStyle = '#38bdf8';
      const gate = toMap(0, -17.5);
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(cx - 9, cz - 46, 18, 92);
      // Wand shop
      ctx.fillStyle = '#f59e0b';
      const wandShop = toMap(-8.5, 4);
      ctx.fillRect(wandShop.x - 6, wandShop.y - 7, 12, 14);
      // Tome stall
      ctx.fillStyle = '#10b981';
      const tomeShop = toMap(8.5, 4);
      ctx.fillRect(tomeShop.x - 6, tomeShop.y - 7, 12, 14);
      // Archive Gate
      ctx.fillStyle = '#38bdf8';
      const archive = toMap(0, -19.5);
      ctx.beginPath();
      ctx.arc(archive.x, archive.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player marker + facing arrow
    const p = toMap(telemetry.x, telemetry.z);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-telemetry.yaw);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 4.5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4.5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [telemetry, currentZone]);

  return (
    <div className="relative overflow-hidden rounded-full border-2 border-amber-400/50 bg-slate-950/90 shadow-lg">
      <canvas ref={canvasRef} width={116} height={116} className="block h-[108px] w-[108px]" />
      <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-bold text-amber-300/80">
        N
      </span>
    </div>
  );
};

export const GameHUD: React.FC = () => {
  const customization = useGameStore((s) => s.customization);
  const currentChapter = useGameStore((s) => s.currentChapter);
  const currentZone = useGameStore((s) => s.currentZone);
  const playerHealth = useGameStore((s) => s.playerHealth);
  const playerMana = useGameStore((s) => s.playerMana);
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const unlockedSpells = useGameStore((s) => s.unlockedSpells);
  const selectedSpell = useGameStore((s) => s.selectedSpell);
  const selectSpell = useGameStore((s) => s.selectSpell);
  const quests = useGameStore((s) => s.quests);
  const interactionPrompt = useGameStore((s) => s.interactionPrompt);
  const toasts = useGameStore((s) => s.toasts);
  const activePanel = useGameStore((s) => s.activePanel);
  const togglePanel = useGameStore((s) => s.togglePanel);
  const cinematic = useGameStore((s) => s.cinematic);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const isTransitioningZone = useGameStore((s) => s.isTransitioningZone);
  const isFlying = useGameStore((s) => s.isFlying);
  const aegisActiveUntil = useGameStore((s) => s.aegisActiveUntil);

  const wand = WAND_CATALOG.find((w) => w.id === equippedWandId);
  const activeMainQuest = quests.find((q) => !q.isSideQuest && q.status === 'active');
  const activeSideQuest = quests.find((q) => q.isSideQuest && q.status === 'active');
  const shieldOn = aegisActiveUntil > performance.now() / 1000;

  const ZONE_LABELS: Record<string, string> = {
    mysterious_home: 'Bramblewood Cottage',
    magical_market: 'Lanternwick Market',
    enchanted_train: 'Enchanted Express',
    astralwick_castle: 'Astralwick Castle',
    forbidden_forest: 'Whispering Woods',
    underground_chambers: 'Sunken Chambers',
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  if (cinematic?.active) return null;

  return (
    <>
      {/* Zone Transition Fade */}
      <AnimatePresence>
        {isTransitioningZone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950"
          >
            <div className="flex flex-col items-center gap-2 text-amber-200">
              <Sparkles className="h-8 w-8 animate-spin text-amber-400" />
              <span className="font-display text-sm tracking-[0.3em] uppercase">Stepping Through the Waygate...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Subtle Aiming Reticle when Wand Equipped */}
      {equippedWandId && activePanel === 'none' && !activeDialogue && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="h-2.5 w-2.5 rounded-full border border-amber-200/75 bg-amber-300/20 shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-5">
        {/* Top-Left: Wizard Status + Quest Objective */}
        <div className="flex flex-col gap-3 max-w-xs">
          <div
            data-ui-interactive="true"
            className="pointer-events-auto rounded-xl border border-amber-400/30 bg-slate-950/75 px-3.5 py-2.5 backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-xs font-bold tracking-wider text-amber-200">
                  {customization.name}
                </div>
                <div className="text-[10px] text-slate-400">
                  Ch. {currentChapter} • {ZONE_LABELS[currentZone] ?? currentZone}
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/90 px-2 py-0.5 text-[10px] text-amber-200">
                <Wand2 className="h-3 w-3 text-amber-300" />
                <span>{wand ? wand.wood : 'No Wand'}</span>
              </div>
            </div>

            {/* Health & Arcane Energy Bars */}
            <div className="mt-2 space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all"
                  style={{ width: `${playerHealth}%` }}
                />
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-400 transition-all"
                  style={{ width: `${playerMana}%` }}
                />
              </div>
            </div>
          </div>

          {/* Active Quest Tracker */}
          {activeMainQuest && (
            <div className="rounded-xl border border-slate-700/70 bg-slate-950/70 px-3.5 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Compass className="h-3.5 w-3.5" />
                <span>{activeMainQuest.title}</span>
              </div>
              <ul className="mt-1.5 space-y-1">
                {activeMainQuest.objectives.map((obj) => (
                  <li key={obj.id} className="flex items-start gap-1.5 text-[11px] leading-tight">
                    {obj.completed ? (
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400/70" />
                    )}
                    <span className={obj.completed ? 'text-slate-400 line-through' : 'text-slate-100'}>
                      {obj.description}
                      {obj.targetCount !== undefined && ` (${obj.currentCount ?? 0}/${obj.targetCount})`}
                    </span>
                  </li>
                ))}
              </ul>
              {activeSideQuest && (
                <div className="mt-2 border-t border-slate-800 pt-1.5 text-[10px] text-sky-300/90">
                  Side: {activeSideQuest.objectives[0].description} ({activeSideQuest.objectives[0].currentCount ?? 0}/
                  {activeSideQuest.objectives[0].targetCount})
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Toast Notifications */}
        <div className="pointer-events-none flex flex-col items-center gap-2">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: -14, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-sm rounded-xl border border-amber-400/45 bg-slate-950/90 px-4 py-2.5 text-center shadow-xl backdrop-blur-md"
              >
                <div className="font-display text-xs font-bold tracking-wider text-amber-200">{t.title}</div>
                {t.subtitle && <div className="mt-0.5 text-[11px] text-slate-300">{t.subtitle}</div>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Top-Right: Mini-map + Quick Menu Buttons */}
        <div className="flex flex-col items-end gap-2.5">
          <div data-ui-interactive="true" className="pointer-events-auto flex items-center gap-1.5">
            <button
              title="Inventory (TAB)"
              onClick={() => togglePanel('inventory')}
              className="rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 text-slate-200 backdrop-blur hover:border-amber-400/60 hover:text-amber-200"
            >
              <Backpack className="h-4 w-4" />
            </button>
            <button
              title="Quest Journal (J)"
              onClick={() => togglePanel('journal')}
              className="rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 text-slate-200 backdrop-blur hover:border-amber-400/60 hover:text-amber-200"
            >
              <BookMarked className="h-4 w-4" />
            </button>
            <button
              title="World Map (M)"
              onClick={() => togglePanel('map')}
              className="rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 text-slate-200 backdrop-blur hover:border-amber-400/60 hover:text-amber-200"
            >
              <MapIcon className="h-4 w-4" />
            </button>
            <button
              title="Toggle Fullscreen"
              onClick={toggleFullscreen}
              className="rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 text-slate-200 backdrop-blur hover:border-amber-400/60 hover:text-amber-200"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <button
              title="Pause (ESC)"
              onClick={() => togglePanel('pause')}
              className="rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 text-slate-200 backdrop-blur hover:border-amber-400/60 hover:text-amber-200"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden sm:block">
            <MiniMap />
          </div>
        </div>
      </div>

      {/* Flight & Shield Status Badges */}
      {(isFlying || shieldOn) && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {isFlying && (
            <div className="flex items-center gap-1.5 rounded-full border border-sky-400/50 bg-sky-950/85 px-3 py-1 text-[11px] font-semibold text-sky-200">
              <Wind className="h-3.5 w-3.5" />
              <span>Broom Flight: SPACE Rise • C Descend • WASD Steer</span>
            </div>
          )}
          {shieldOn && (
            <div className="flex items-center gap-1.5 rounded-full border border-purple-400/50 bg-purple-950/85 px-3 py-1 text-[11px] font-semibold text-purple-200">
              <Shield className="h-3.5 w-3.5" />
              <span>Aegis Ward Active</span>
            </div>
          )}
        </div>
      )}

      {/* Contextual Interaction Prompt */}
      <AnimatePresence>
        {interactionPrompt && activePanel === 'none' && !activeDialogue && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2"
          >
            <div className="flex items-center gap-2.5 rounded-full border border-amber-300/60 bg-slate-950/90 px-4 py-2 shadow-lg backdrop-blur-md">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-xs font-extrabold text-slate-950">
                E
              </span>
              <span className="text-xs font-semibold tracking-wide text-amber-100">{interactionPrompt.label}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Spell Bar */}
      {unlockedSpells.length > 0 && activePanel === 'none' && !activeDialogue && (
        <div
          data-ui-interactive="true"
          className="pointer-events-auto fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-950/85 px-3 py-2 backdrop-blur-md"
        >
          {SPELL_ORDER.filter((id) => unlockedSpells.includes(id)).map((spellId) => {
            const sp = SPELL_CATALOG[spellId];
            const active = selectedSpell === spellId;
            return (
              <button
                key={spellId}
                onClick={() => selectSpell(spellId)}
                className={`relative flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                  active
                    ? 'border-amber-300 bg-amber-500/20 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: sp.color, boxShadow: `0 0 8px ${sp.color}` }}
                />
                <span className="font-semibold">{sp.name}</span>
                <span className="rounded bg-slate-800 px-1 text-[10px] text-slate-400">{sp.keyHint}</span>
              </button>
            );
          })}
          <button
            onClick={() => togglePanel('spell_wheel')}
            className="ml-1 rounded-lg border border-slate-700 px-2 py-1 text-[10px] text-slate-300 hover:border-amber-400"
          >
            Wheel (Q)
          </button>
        </div>
      )}

      {/* Spell Selection Wheel Overlay */}
      <AnimatePresence>
        {activePanel === 'spell_wheel' && (
          <motion.div
            data-ui-interactive="true"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm"
            onClick={() => togglePanel('spell_wheel')}
          >
            <div
              className="relative flex h-72 w-72 items-center justify-center rounded-full border-2 border-amber-400/45 bg-slate-900/95 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="font-display text-xs font-bold tracking-widest text-amber-300">SPELL WHEEL</div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {unlockedSpells.length > 0 ? 'Select active charm' : 'No spells learned yet'}
                </div>
              </div>
              {SPELL_ORDER.map((id, idx) => {
                const sp = SPELL_CATALOG[id];
                const unlocked = unlockedSpells.includes(id);
                const angle = (idx / SPELL_ORDER.length) * Math.PI * 2 - Math.PI / 2;
                const x = Math.cos(angle) * 102;
                const y = Math.sin(angle) * 102;
                return (
                  <button
                    key={id}
                    disabled={!unlocked}
                    onClick={() => {
                      selectSpell(id);
                      togglePanel('spell_wheel');
                    }}
                    style={{ transform: `translate(${x}px, ${y}px)` }}
                    className={`absolute flex flex-col items-center rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      !unlocked
                        ? 'border-slate-800 bg-slate-950/60 text-slate-600 cursor-not-allowed'
                        : selectedSpell === id
                          ? 'border-amber-300 bg-amber-500/25 text-amber-100'
                          : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-300'
                    }`}
                  >
                    <span
                      className="mb-0.5 h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: unlocked ? sp.color : '#334155' }}
                    />
                    {sp.name}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Touch Controls */}
      <MobileControls />
    </>
  );
};
