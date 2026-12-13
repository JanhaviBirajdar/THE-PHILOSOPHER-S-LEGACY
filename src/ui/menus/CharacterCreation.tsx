import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Feather, Wand2 } from 'lucide-react';
import { useGameStore } from '../../core/game-state/useGameStore';
import { AccessoryId, HairStyleId, OutfitStyleId } from '../../core/game-state/types';
import { audioEngine } from '../../audio/AudioEngine';

const SKIN_TONES = ['#f0cfb8', '#dfb799', '#c28d68', '#865334', '#4e3020'];
const HAIR_COLORS = ['#191716', '#402619', '#75391e', '#b88838', '#bebcb6', '#2c2238'];
const CLOAK_COLORS = [
  { label: 'Midnight Navy', hex: '#1d2b3a' },
  { label: 'Deep Forest', hex: '#1b2b22' },
  { label: 'Burgundy Crest', hex: '#4a1c21' },
  { label: 'Dusk Plum', hex: '#2c1f35' },
  { label: 'Charcoal Wool', hex: '#1e2024' },
];

const HAIRSTYLES: { id: HairStyleId; label: string }[] = [
  { id: 'swept', label: 'Swept Part' },
  { id: 'tousled', label: 'Tousled' },
  { id: 'braids', label: 'Twin Braids' },
  { id: 'curly', label: 'Curly Crown' },
  { id: 'noble', label: 'Long Wave' },
];

const OUTFITS: { id: OutfitStyleId; label: string }[] = [
  { id: 'scholar', label: 'Academy Robes' },
  { id: 'traveler', label: 'Traveler Coat' },
  { id: 'alchemist', label: 'Alchemist Vest' },
];

const ACCESSORIES: { id: AccessoryId; label: string }[] = [
  { id: 'scarf', label: 'House Scarf' },
  { id: 'spectacles', label: 'Brass Spectacles' },
  { id: 'satchel', label: 'Leather Satchel' },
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
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        className="parchment-panel flex max-h-[92vh] w-full max-w-md flex-col overflow-y-auto rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-4">
          <button
            onClick={() => {
              audioEngine.playUIClick();
              setScreen('main_menu');
            }}
            className="flex items-center gap-1.5 text-xs text-[#b8a789] hover:text-[#e8d5a8]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return</span>
          </button>
          <span className="font-display text-sm font-bold tracking-widest text-[#d3b06b]">
            ENROLLMENT DOSSIER
          </span>
          <Feather className="h-4 w-4 text-[#c9a155]" />
        </div>

        <div className="mt-5 space-y-5 text-sm">
          <div>
            <label className="mb-1.5 block font-display text-[11px] font-semibold uppercase tracking-widest text-[#b6a27e]">
              Wizard Name
            </label>
            <input
              type="text"
              maxLength={24}
              value={customization.name}
              onChange={(e) => updateCustomization({ name: e.target.value })}
              placeholder="Enter your name..."
              className="w-full rounded border border-[#8c6d32]/45 bg-[#120f0d] px-3.5 py-2 text-[#f0e2c3] outline-none focus:border-[#d3b06b]"
            />
          </div>

          <div>
            <label className="mb-2 block font-display text-[11px] font-semibold uppercase tracking-widest text-[#b6a27e]">
              Complexion
            </label>
            <div className="flex gap-2.5">
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone}
                  onClick={() => updateCustomization({ skinTone: tone })}
                  style={{ backgroundColor: tone }}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    customization.skinTone === tone ? 'scale-110 border-[#e2c27d]' : 'border-[#3a3126]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block font-display text-[11px] font-semibold uppercase tracking-widest text-[#b6a27e]">
              Hairstyle &amp; Shade
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {HAIRSTYLES.map((h) => (
                <button
                  key={h.id}
                  onClick={() => updateCustomization({ hairStyle: h.id })}
                  className={`rounded border px-2 py-1.5 text-xs transition ${
                    customization.hairStyle === h.id
                      ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                      : 'border-[#4a3e30] bg-[#14110f] text-[#b4a487] hover:border-[#8c6d32]'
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
                    customization.hairColor === color ? 'scale-110 border-[#e2c27d]' : 'border-[#3a3126]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block font-display text-[11px] font-semibold uppercase tracking-widest text-[#b6a27e]">
              Attire &amp; Wool Cloak
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {OUTFITS.map((o) => (
                <button
                  key={o.id}
                  onClick={() => updateCustomization({ outfitStyle: o.id })}
                  className={`rounded border px-2 py-1.5 text-xs transition ${
                    customization.outfitStyle === o.id
                      ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                      : 'border-[#4a3e30] bg-[#14110f] text-[#b4a487] hover:border-[#8c6d32]'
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
                  className={`h-7 w-7 rounded border-2 ${
                    customization.cloakColor === c.hex ? 'scale-110 border-[#e2c27d]' : 'border-[#3a3126]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block font-display text-[11px] font-semibold uppercase tracking-widest text-[#b6a27e]">
              Garment Accent
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {ACCESSORIES.map((a) => (
                <button
                  key={a.id}
                  onClick={() => updateCustomization({ accessory: a.id })}
                  className={`rounded border px-2.5 py-1.5 text-xs transition ${
                    customization.accessory === a.id
                      ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                      : 'border-[#4a3e30] bg-[#14110f] text-[#b4a487] hover:border-[#8c6d32]'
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
            if (!customization.name.trim()) updateCustomization({ name: 'Rowan Ashford' });
            startNewGame();
          }}
          className="brass-btn mt-6 flex items-center justify-center gap-2 rounded px-5 py-3.5 font-display text-sm font-bold tracking-widest transition"
        >
          <Wand2 className="h-4 w-4" />
          <span>BEGIN CHRONICLE</span>
        </button>
      </motion.div>
    </div>
  );
};
