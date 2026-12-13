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

    // Antique Parchment Compass Background
    ctx.fillStyle = '#14110e';
    ctx.fillRect(0, 0, w, h);

    const scale = 2.0;
    const cx = w / 2;
    const cz = h / 2;
    const toMap = (wx: number, wz: number) => ({ x: cx + wx * scale, y: cz + wz * scale });

    ctx.fillStyle = '#332c24';
    ctx.fillRect(cx - 6, cz - 42, 12, 82);

    ctx.fillStyle = '#b9934c';
    if (currentZone === 'mysterious_home') {
      const cot = toMap(0, 11.5);
      ctx.fillRect(cot.x - 10, cot.y - 6, 20, 12);
    } else if (currentZone === 'magical_market') {
      const ws = toMap(-8.5, 4);
      ctx.fillRect(ws.x - 5, ws.y - 6, 10, 12);
    }

    const p = toMap(telemetry.x, telemetry.z);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-telemetry.yaw);
    ctx.fillStyle = '#e2c27d';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, 1.5);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [telemetry, currentZone]);

  return (
    <div className="relative overflow-hidden rounded-full border-2 border-[#a88442]/70 bg-[#120f0c]/90 shadow-xl">
      <canvas ref={canvasRef} width={110} height={110} className="block h-[102px] w-[102px]" />
      <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 font-display text-[9px] font-bold text-[#d3b06b]">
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
    mysterious_home: 'Bramblewood Manor',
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
      <AnimatePresence>
        {isTransitioningZone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#09080c]"
          >
            <div className="flex flex-col items-center gap-2 text-[#e2c27d]">
              <Sparkles className="h-7 w-7 animate-spin text-[#c9a155]" />
              <span className="font-display text-sm tracking-[0.3em] uppercase">Passing Through the Mist...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Brass Aiming Reticle */}
      {equippedWandId && activePanel === 'none' && !activeDialogue && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="h-2 w-2 rounded-full border border-[#e2c27d]/70 bg-[#c9a155]/25" />
        </div>
      )}

      {/* Minimal Dark-Parchment Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-5">
        <div className="flex flex-col gap-2.5 max-w-xs">
          <div
            data-ui-interactive="true"
            className="parchment-panel pointer-events-auto rounded px-3.5 py-2.5"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-xs font-bold tracking-wider text-[#f0e2c3]">
                  {customization.name}
                </div>
                <div className="text-[11px] italic text-[#b4a487]">
                  Chapter {currentChapter} • {ZONE_LABELS[currentZone] ?? currentZone}
                </div>
              </div>
              <div className="flex items-center gap-1 rounded border border-[#8c6d32]/45 bg-[#120f0c] px-2 py-0.5 text-[11px] text-[#d8c59e]">
                <Wand2 className="h-3 w-3 text-[#c9a155]" />
                <span>{wand ? wand.wood : 'Unbound'}</span>
              </div>
            </div>

            <div className="mt-2 space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#1d1814] border border-[#4a3c2c]">
                <div className="h-full bg-gradient-to-r from-[#6e2424] to-[#a83838] transition-all" style={{ width: `${playerHealth}%` }} />
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#1d1814] border border-[#4a3c2c]">
                <div className="h-full bg-gradient-to-r from-[#8f6c32] to-[#d4af62] transition-all" style={{ width: `${playerMana}%` }} />
              </div>
            </div>
          </div>

          {activeMainQuest && (
            <div className="parchment-card rounded px-3.5 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-[#d3b06b]">
                <Compass className="h-3.5 w-3.5" />
                <span>{activeMainQuest.title}</span>
              </div>
              <ul className="mt-1.5 space-y-1">
                {activeMainQuest.objectives.map((obj) => (
                  <li key={obj.id} className="flex items-start gap-1.5 text-xs leading-snug">
                    {obj.completed ? (
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#7fb88c]" />
                    ) : (
                      <Circle className="mt-0.5 h-3 w-3 shrink-0 text-[#c9a155]/70" />
                    )}
                    <span className={obj.completed ? 'text-[#847864] line-through' : 'text-[#ece2cc]'}>
                      {obj.description}
                      {obj.targetCount !== undefined && ` (${obj.currentCount ?? 0}/${obj.targetCount})`}
                    </span>
                  </li>
                ))}
              </ul>
              {activeSideQuest && (
                <div className="mt-2 border-t border-[#8c6d32]/25 pt-1 text-[11px] italic text-[#b6a68c]">
                  Side: {activeSideQuest.objectives[0].description} ({activeSideQuest.objectives[0].currentCount ?? 0}/
                  {activeSideQuest.objectives[0].targetCount})
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center Parchment Notifications */}
        <div className="pointer-events-none flex flex-col items-center gap-2">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="parchment-panel max-w-sm rounded px-5 py-2.5 text-center"
              >
                <div className="font-display text-xs font-bold tracking-widest text-[#e8d5a8]">{t.title}</div>
                {t.subtitle && <div className="mt-0.5 text-xs italic text-[#c4b599]">{t.subtitle}</div>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Top-Right Antique Brass Controls & Compass */}
        <div className="flex flex-col items-end gap-2.5">
          <div data-ui-interactive="true" className="pointer-events-auto flex items-center gap-1.5">
            <button
              title="Satchel (TAB)"
              onClick={() => togglePanel('inventory')}
              className="parchment-card rounded p-2 text-[#d8c59e] hover:border-[#d3b06b]"
            >
              <Backpack className="h-4 w-4" />
            </button>
            <button
              title="Chronicle Journal (J)"
              onClick={() => togglePanel('journal')}
              className="parchment-card rounded p-2 text-[#d8c59e] hover:border-[#d3b06b]"
            >
              <BookMarked className="h-4 w-4" />
            </button>
            <button
              title="Realm Map (M)"
              onClick={() => togglePanel('map')}
              className="parchment-card rounded p-2 text-[#d8c59e] hover:border-[#d3b06b]"
            >
              <MapIcon className="h-4 w-4" />
            </button>
            <button
              title="Fullscreen"
              onClick={toggleFullscreen}
              className="parchment-card rounded p-2 text-[#d8c59e] hover:border-[#d3b06b]"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <button
              title="Pause (ESC)"
              onClick={() => togglePanel('pause')}
              className="parchment-card rounded p-2 text-[#d8c59e] hover:border-[#d3b06b]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
          <div className="hidden sm:block">
            <MiniMap />
          </div>
        </div>
      </div>

      {(isFlying || shieldOn) && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {isFlying && (
            <div className="parchment-panel flex items-center gap-1.5 rounded px-3.5 py-1 text-xs text-[#e8d5a8]">
              <Wind className="h-3.5 w-3.5 text-[#c9a155]" />
              <span>Astral Broom: SPACE Rise • C Descend • WASD Steer</span>
            </div>
          )}
          {shieldOn && (
            <div className="parchment-panel flex items-center gap-1.5 rounded px-3.5 py-1 text-xs text-[#e8d5a8]">
              <Shield className="h-3.5 w-3.5 text-[#c9a155]" />
              <span>Aegis Ward Active</span>
            </div>
          )}
        </div>
      )}

      {/* Interaction Prompt */}
      <AnimatePresence>
        {interactionPrompt && activePanel === 'none' && !activeDialogue && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2"
          >
            <div className="parchment-panel flex items-center gap-2.5 rounded px-4 py-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-[#c9a155] font-display text-[11px] font-bold text-[#120f0c]">
                E
              </span>
              <span className="text-xs font-semibold tracking-wide text-[#f0e2c3]">{interactionPrompt.label}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Antique Spell Bar */}
      {unlockedSpells.length > 0 && activePanel === 'none' && !activeDialogue && (
        <div
          data-ui-interactive="true"
          className="parchment-panel pointer-events-auto fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded px-3 py-1.5"
        >
          {SPELL_ORDER.filter((id) => unlockedSpells.includes(id)).map((spellId) => {
            const sp = SPELL_CATALOG[spellId];
            const active = selectedSpell === spellId;
            return (
              <button
                key={spellId}
                onClick={() => selectSpell(spellId)}
                className={`flex items-center gap-2 rounded border px-2.5 py-1 text-xs transition ${
                  active
                    ? 'border-[#e2c27d] bg-[#c9a155]/25 text-[#f4e7c8]'
                    : 'border-[#3a3126] bg-[#14110e] text-[#b4a487] hover:border-[#8c6d32]'
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sp.color }} />
                <span className="font-display text-[11px] font-semibold">{sp.name}</span>
                <span className="text-[10px] text-[#8c7b60]">({sp.keyHint})</span>
              </button>
            );
          })}
          <button
            onClick={() => togglePanel('spell_wheel')}
            className="ml-1 rounded border border-[#4a3e30] px-2 py-1 text-[10px] text-[#c4b599] hover:border-[#c9a155]"
          >
            Wheel (Q)
          </button>
        </div>
      )}

      {/* Spell Wheel */}
      <AnimatePresence>
        {activePanel === 'spell_wheel' && (
          <motion.div
            data-ui-interactive="true"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => togglePanel('spell_wheel')}
          >
            <div
              className="parchment-panel relative flex h-72 w-72 items-center justify-center rounded-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="font-display text-xs font-bold tracking-widest text-[#d3b06b]">GRIMOIRE WHEEL</div>
                <div className="mt-1 text-xs italic text-[#a8987c]">Select active incantation</div>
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
                    className={`absolute flex flex-col items-center rounded border px-2.5 py-1.5 text-xs transition ${
                      !unlocked
                        ? 'border-[#2c251d] bg-[#120f0c] text-[#574d3e] cursor-not-allowed'
                        : selectedSpell === id
                          ? 'border-[#e2c27d] bg-[#c9a155]/25 text-[#f4e7c8]'
                          : 'border-[#5c4c38] bg-[#161310] text-[#dcd0b8] hover:border-[#d3b06b]'
                    }`}
                  >
                    <span className="mb-0.5 h-2 w-2 rounded-full" style={{ backgroundColor: unlocked ? sp.color : '#3a3126' }} />
                    <span className="font-display text-[11px]">{sp.name}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <MobileControls />
    </>
  );
};
