import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, Wand2 } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';
import { AccessoryId, HairStyleId, OutfitStyleId } from '../../core/game-state/types';
import { audioEngine } from '../../audio/AudioEngine';

const SKIN_TONES = ['#f5d4be', '#e8be9e', '#c9936b', '#8d5938', '#523222'];
const HAIR_COLORS = ['#1d1917', '#4a2e1f', '#8c4421', '#d9a441', '#cbd5e1', '#3b2b54'];
const CLOAK_COLORS = [
  { label: 'Astral Sapphire', hex: '#1e3a5f' },
  { label: 'Forest Emerald', hex: '#14532d' },
  { label: 'Ember Crimson', hex: '#7f1d1d' },
  { label: 'Twilight Violet', hex: '#4c1d95' },
  { label: 'Obsidian Slate', hex: '#1f2937' },
];

const HAIRSTYLES: { id: HairStyleId; label: string }[] = [
  { id: 'swept', label: 'Swept Fringe' },
  { id: 'tousled', label: 'Tousled Spikes' },
  { id: 'braids', label: 'Twin Braids' },
  { id: 'curly', label: 'Curly Crown' },
  { id: 'noble', label: 'Noble Wave' },
];

const OUTFITS: { id: OutfitStyleId; label: string }[] = [
  { id: 'scholar', label: 'Academy Scholar' },
  { id: 'traveler', label: 'Wayfarer Coat' },
  { id: 'alchemist', label: 'Alchemist Vest' },
];

const ACCESSORIES: { id: AccessoryId; label: string }[] = [
  { id: 'scarf', label: 'Astral Scarf' },
  { id: 'spectacles', label: 'Brass Spectacles' },
  { id: 'satchel', label: 'Rune Satchel' },
  { id: 'none', label: 'None' },
];

export const CharacterCreation: React.FC = () => {
  const customization = useGameStore((s) => s.customization);
  const updateCustomization = useGameStore((s) => s.updateCustomization);
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-20 flex items-center justify-end p-4 md:p-10 pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-y-auto rounded-2xl border border-amber-400/35 bg-slate-950/85 p-6 shadow-2xl backdrop-blur-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <button
            onClick={() => {
              audioEngine.playUIClick();
              setScreen('main_menu');
            }}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-amber-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <span className="font-display text-sm font-bold tracking-wider text-amber-300">
            CREATE YOUR WIZARD
          </span>
          <Sparkles className="h-4 w-4 text-amber-400" />
        </div>

        <div className="mt-5 space-y-5 text-sm">
          {/* Name */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Wizard Name
            </label>
            <input
              type="text"
              maxLength={24}
              value={customization.name}
              onChange={(e) => updateCustomization({ name: e.target.value })}
              placeholder="Enter your name..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-amber-50 outline-none focus:border-amber-400"
            />
          </div>

          {/* Skin Tone */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Complexion
            </label>
            <div className="flex gap-2.5">
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone}
                  onClick={() => updateCustomization({ skinTone: tone })}
                  style={{ backgroundColor: tone }}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    customization.skinTone === tone ? 'scale-110 border-amber-300 ring-2 ring-amber-400/40' : 'border-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Hairstyle */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Hairstyle
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {HAIRSTYLES.map((h) => (
                <button
                  key={h.id}
                  onClick={() => updateCustomization({ hairStyle: h.id })}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    customization.hairStyle === h.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              {HAIR_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => updateCustomization({ hairColor: color })}
                  style={{ backgroundColor: color }}
                  className={`h-6 w-6 rounded-full border-2 ${
                    customization.hairColor === color ? 'scale-110 border-amber-300' : 'border-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Outfit & Cloak */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Attire &amp; Cloak
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {OUTFITS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => updateCustomization({ outfitStyle: o.id })}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                    customization.outfitStyle === o.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {CLOAK_COLORS.map((c) => (
                <button
                  key={c.hex}
                  title={c.label}
                  onClick={() => updateCustomization({ cloakColor: c.hex })}
                  style={{ backgroundColor: c.hex }}
                  className={`h-7 w-7 rounded-lg border-2 ${
                    customization.cloakColor === c.hex ? 'scale-110 border-amber-300' : 'border-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Accessory */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Accessory
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ACCESSORIES.map((a) => (
                <button
                  key={a.id}
                  onClick={() => updateCustomization({ accessory: a.id })}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    customization.accessory === a.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            audioEngine.unlock();
            audioEngine.playChime(1.0);
            if (!customization.name.trim()) {
              updateCustomization({ name: 'Rowan Ashford' });
            }
            startNewGame();
          }}
          className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-3.5 font-display text-sm font-bold tracking-wider text-slate-950 shadow-lg shadow-amber-500/25 transition hover:from-amber-400 hover:to-amber-500"
        >
          <Wand2 className="h-4 w-4" />
          <span>BEGIN ADVENTURE</span>
        </button>
      </motion.div>
    </div>
  );
};
