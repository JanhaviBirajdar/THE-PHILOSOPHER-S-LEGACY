import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Home, Play, Save, Settings, Sliders, X } from 'lucide-react';
import { QualityPreset } from '../../core/game-state/types';
import { useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';

export const PauseModal: React.FC = () => {
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const saveGame = useGameStore((s) => s.saveGame);
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-sm rounded-lg p-6"
      >
        <h2 className="text-center font-display text-2xl font-bold tracking-widest text-[#e8d5a8]">CHRONICLE PAUSED</h2>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            onClick={() => setActivePanel('none')}
            className="brass-btn flex items-center justify-center gap-2 rounded py-3 font-display text-xs font-bold uppercase tracking-widest"
          >
            <Play className="h-4 w-4" />
            <span>Resume Adventure</span>
          </button>
          <button
            onClick={() => saveGame(true)}
            className="parchment-card flex items-center justify-center gap-2 rounded py-2.5 text-xs font-semibold text-[#ece2cc] hover:border-[#c9a155]"
          >
            <Save className="h-4 w-4 text-[#7fb88c]" />
            <span>Record Checkpoint</span>
          </button>
          <button
            onClick={() => setActivePanel('settings')}
            className="parchment-card flex items-center justify-center gap-2 rounded py-2.5 text-xs font-semibold text-[#dcd0b8] hover:border-[#c9a155]"
          >
            <Settings className="h-4 w-4 text-[#c9a155]" />
            <span>Settings &amp; Graphics</span>
          </button>
          <button
            onClick={() => setActivePanel('howto')}
            className="parchment-card flex items-center justify-center gap-2 rounded py-2.5 text-xs font-semibold text-[#dcd0b8] hover:border-[#c9a155]"
          >
            <BookOpen className="h-4 w-4 text-[#c9a155]" />
            <span>Grimoire Guide</span>
          </button>
          <button
            onClick={() => {
              saveGame(false);
              setScreen('main_menu');
            }}
            className="flex items-center justify-center gap-2 rounded border border-[#7f2b2b] bg-[#291314] py-2.5 text-xs font-semibold text-[#e6b8b8] hover:bg-[#3a1a1c]"
          >
            <Home className="h-4 w-4" />
            <span>Save &amp; Main Menu</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export const SettingsModal: React.FC = () => {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const screen = useGameStore((s) => s.screen);

  const handleClose = () => setActivePanel(screen === 'playing' ? 'pause' : 'none');

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-md rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3.5">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-[#c9a155]" />
            <h2 className="font-display text-lg font-bold tracking-wider text-[#e8d5a8]">Settings</h2>
          </div>
          <button onClick={handleClose} className="rounded p-1 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div>
            <label className="mb-1.5 block font-display text-[11px] font-semibold uppercase tracking-widest text-[#b6a27e]">
              Rendering Quality Preset
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as QualityPreset[]).map((q) => (
                <button
                  key={q}
                  onClick={() => updateSettings({ quality: q })}
                  className={`rounded border py-2 font-display text-[11px] font-bold uppercase transition ${
                    settings.quality === q
                      ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                      : 'border-[#4a3e30] bg-[#14110e] text-[#8e826f] hover:text-[#e8d5a8]'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[#d6c8ad]">
              <span>Master Volume</span>
              <span>{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => {
                updateSettings({ masterVolume: Number(e.target.value) });
                audioEngine.syncVolumes();
              }}
              className="mt-1 w-full accent-[#c9a155]"
            />
          </div>

          <div>
            <div className="flex justify-between text-[#d6c8ad]">
              <span>Music &amp; Ambience</span>
              <span>{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => {
                updateSettings({ musicVolume: Number(e.target.value) });
                audioEngine.syncVolumes();
              }}
              className="mt-1 w-full accent-[#c9a155]"
            />
          </div>

          <div>
            <div className="flex justify-between text-[#d6c8ad]">
              <span>Camera Distance</span>
              <span>{settings.cameraDistance.toFixed(1)}m</span>
            </div>
            <input
              type="range"
              min={3.2}
              max={7.5}
              step={0.2}
              value={settings.cameraDistance}
              onChange={(e) => updateSettings({ cameraDistance: Number(e.target.value) })}
              className="mt-1 w-full accent-[#c9a155]"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-display text-[11px] font-semibold uppercase tracking-widest text-[#b6a27e]">
              Touch Controls
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'always', 'off'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => updateSettings({ showMobileControls: m })}
                  className={`rounded border py-1.5 font-display text-[11px] font-semibold uppercase ${
                    settings.showMobileControls === m
                      ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                      : 'border-[#4a3e30] bg-[#14110e] text-[#8e826f]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export const HowToPlayModal: React.FC = () => {
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const screen = useGameStore((s) => s.screen);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel w-full max-w-lg rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#c9a155]" />
            <h2 className="font-display text-lg font-bold tracking-wider text-[#e8d5a8]">Grimoire &amp; Controls</h2>
          </div>
          <button
            onClick={() => setActivePanel(screen === 'playing' ? 'pause' : 'none')}
            className="rounded p-1 text-[#9f927d] hover:text-[#f0e2c3]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
          {[
            ['W / A / S / D', 'Move Wizard'],
            ['SHIFT', 'Sprint'],
            ['SPACE', 'Jump / Broom Rise'],
            ['C', 'Crouch / Broom Descend'],
            ['Mouse Drag', 'Orbit Camera'],
            ['Scroll Wheel', 'Zoom Distance'],
            ['E', 'Interact / Speak'],
            ['F or Click', 'Cast Selected Spell'],
            ['1 – 6 / Q', 'Switch Spell / Wheel'],
            ['TAB / J / M', 'Satchel / Journal / Map'],
          ].map(([key, action]) => (
            <div key={key} className="parchment-card flex items-center justify-between rounded px-3 py-2">
              <span className="font-display text-[11px] font-bold text-[#d3b06b]">{key}</span>
              <span className="text-[#dcd0b8]">{action}</span>
            </div>
          ))}
        </div>

        <p className="mt-4 rounded border border-[#8c6d32]/35 bg-[#120f0c] p-3 text-sm italic leading-relaxed text-[#cbbba0]">
          Unravel the omens at Bramblewood Manor, claim your wand in Lanternwick Market, mend the Enchanted Express with <strong>Reparo</strong>, attend all five classes in Astralwick Castle, rescue the Stag-Guardian of the Whispering Woods, and conquer the Sunken Chambers.
        </p>
      </motion.div>
    </div>
  );
};
