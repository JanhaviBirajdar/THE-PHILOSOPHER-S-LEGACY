import React, { useEffect, useRef, useState } from 'react';
import { inputManager } from '../../core/engine/InputManager';
import { useGameStore } from '../../core/game-state/useGameStore';

export const MobileControls: React.FC = () => {
  const showMode = useGameStore((s) => s.settings.showMobileControls);
  const unlockedSpells = useGameStore((s) => s.unlockedSpells);
  const selectedSpell = useGameStore((s) => s.selectedSpell);
  const selectSpell = useGameStore((s) => s.selectSpell);
  const activePanel = useGameStore((s) => s.activePanel);
  const activeDialogue = useGameStore((s) => s.activeDialogue);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);
  const padRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  const visible =
    activePanel === 'none' &&
    !activeDialogue &&
    (showMode === 'always' || (showMode === 'auto' && isTouchDevice));

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnob({ x: kx, y: ky });
    inputManager.setMobileJoystick(kx / maxR, ky / maxR);
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    inputManager.setMobileJoystick(0, 0);
  };

  const cycleSpell = () => {
    if (unlockedSpells.length === 0) return;
    const idx = unlockedSpells.indexOf(selectedSpell);
    const next = unlockedSpells[(idx + 1) % unlockedSpells.length];
    selectSpell(next);
  };

  return (
    <div data-ui-interactive="true" className="pointer-events-none fixed inset-0 z-20 flex items-end justify-between p-5">
      {/* Left Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-amber-300/35 bg-slate-950/55 backdrop-blur-sm touch-none"
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="h-12 w-12 rounded-full border border-amber-200/70 bg-amber-400/35 shadow-lg"
        />
      </div>

      {/* Right Action Buttons */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2.5">
        <button
          onClick={() => {
            const next = !sprintActive;
            setSprintActive(next);
            inputManager.setMobileSprint(next);
          }}
          className={`rounded-full border px-3.5 py-2.5 text-[11px] font-bold ${
            sprintActive
              ? 'border-amber-300 bg-amber-500/35 text-amber-100'
              : 'border-slate-600 bg-slate-950/70 text-slate-200'
          }`}
        >
          SPRINT
        </button>
        <button
          onClick={() => inputManager.triggerJump()}
          className="rounded-full border border-slate-600 bg-slate-950/70 px-3.5 py-2.5 text-[11px] font-bold text-slate-100 active:bg-amber-500/30"
        >
          JUMP
        </button>
        <button
          onClick={() => inputManager.triggerInteract()}
          className="rounded-full border border-amber-400/60 bg-amber-500/20 px-3.5 py-2.5 text-[11px] font-bold text-amber-100 active:bg-amber-500/40"
        >
          INTERACT
        </button>
        <button
          onClick={() => inputManager.triggerCast()}
          className="rounded-full border border-sky-400/60 bg-sky-500/25 px-3.5 py-2.5 text-[11px] font-bold text-sky-100 active:bg-sky-500/45"
        >
          CAST
        </button>
        {unlockedSpells.length > 0 && (
          <button
            onClick={cycleSpell}
            className="col-span-2 rounded-full border border-indigo-400/50 bg-indigo-950/80 py-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200"
          >
            Spell: {selectedSpell} (Tap to Switch)
          </button>
        )}
      </div>
    </div>
  );
};
