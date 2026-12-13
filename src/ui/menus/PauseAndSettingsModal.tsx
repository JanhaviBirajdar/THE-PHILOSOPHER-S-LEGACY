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
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm rounded-2xl border border-amber-400/40 bg-slate-900/95 p-6 shadow-2xl"
      >
        <h2 className="text-center font-display text-2xl font-bold tracking-wider text-amber-200">PAUSED</h2>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            onClick={() => setActivePanel('none')}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-amber-400"
          >
            <Play className="h-4 w-4" />
            <span>Resume Adventure</span>
          </button>
          <button
            onClick={() => saveGame(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 py-2.5 text-xs font-semibold text-amber-100 hover:border-amber-400"
          >
            <Save className="h-4 w-4 text-emerald-400" />
            <span>Save Progress Now</span>
          </button>
          <button
            onClick={() => setActivePanel('settings')}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 py-2.5 text-xs font-semibold text-slate-200 hover:border-amber-400"
          >
            <Settings className="h-4 w-4 text-amber-300" />
            <span>Settings</span>
          </button>
          <button
            onClick={() => setActivePanel('howto')}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/80 py-2.5 text-xs font-semibold text-slate-200 hover:border-amber-400"
          >
            <BookOpen className="h-4 w-4 text-sky-300" />
            <span>How to Play</span>
          </button>
          <button
            onClick={() => {
              saveGame(false);
              setScreen('main_menu');
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-950/50"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-2xl border border-amber-400/40 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-lg font-bold text-amber-100">Settings</h2>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Graphics Quality */}
          <div>
            <label className="mb-1.5 block font-semibold uppercase tracking-wider text-slate-400">
              Graphics Quality Preset
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as QualityPreset[]).map((q) => (
                <button
                  key={q}
                  onClick={() => updateSettings({ quality: q })}
                  className={`rounded-lg border py-2 font-bold uppercase transition ${
                    settings.quality === q
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Audio Sliders */}
          <div>
            <div className="flex justify-between text-slate-300">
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
              className="mt-1 w-full accent-amber-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-slate-300">
              <span>Music Volume</span>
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
              className="mt-1 w-full accent-amber-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-slate-300">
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
              className="mt-1 w-full accent-amber-400"
            />
          </div>

          {/* Mobile Controls */}
          <div>
            <label className="mb-1.5 block font-semibold uppercase tracking-wider text-slate-400">
              Virtual Touch Controls
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'always', 'off'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => updateSettings({ showMobileControls: m })}
                  className={`rounded-lg border py-1.5 font-semibold uppercase ${
                    settings.showMobileControls === m
                      ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400'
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg rounded-2xl border border-amber-400/40 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-sky-300" />
            <h2 className="font-display text-lg font-bold text-amber-100">Controls &amp; Spellcraft Guide</h2>
          </div>
          <button
            onClick={() => setActivePanel(screen === 'playing' ? 'pause' : 'none')}
            className="rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
          {[
            ['W / A / S / D', 'Move Wizard'],
            ['SHIFT', 'Sprint'],
            ['SPACE', 'Jump'],
            ['C', 'Toggle Crouch'],
            ['Mouse Drag', 'Orbit Camera'],
            ['Scroll Wheel', 'Zoom Camera'],
            ['E', 'Interact / Speak'],
            ['F or Click', 'Cast Selected Spell'],
            ['1 – 5 / Q', 'Switch Spell / Wheel'],
            ['TAB / J / M', 'Inventory / Journal / Map'],
          ].map(([key, action]) => (
            <div key={key} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2">
              <span className="font-bold text-amber-300">{key}</span>
              <span className="text-slate-300">{action}</span>
            </div>
          ))}
        </div>

        <p className="mt-4 rounded-xl border border-sky-400/25 bg-sky-950/30 p-3 text-xs leading-relaxed text-slate-300">
          <strong className="text-sky-200">Quest Flow:</strong> Investigate the 3 glowing phenomena in Bramblewood Garden, speak to Envoy Aurelia, step through the Moonstone Waygate to Lanternwick Market, bind a wand at Vespera&apos;s shop, collect the Spellbook, then cast <strong>Lumis (1)</strong> and <strong>Kinetis (2)</strong> to unseal the Archive Gate!
        </p>
      </motion.div>
    </div>
  );
};
