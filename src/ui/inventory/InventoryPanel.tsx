import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Backpack, BookOpen, Compass, FlaskConical, Key, Leaf, ScrollText, Sparkles, Wand2, X } from 'lucide-react';
import { InventoryItem, ItemCategory } from '../../core/game-state/types';
import { useGameStore } from '../../core/game-state/useGameStore';

const CATEGORIES: { id: ItemCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'wands', label: 'Wands' },
  { id: 'spellbooks', label: 'Grimoires' },
  { id: 'potions', label: 'Elixirs' },
  { id: 'ingredients', label: 'Reagents' },
  { id: 'magical_objects', label: 'Relics' },
  { id: 'collectibles', label: 'Shards' },
  { id: 'quest_items', label: 'Chronicle' },
];

function ItemIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'wand':
      return <Wand2 className="h-5 w-5 text-[#d3b06b]" />;
    case 'book':
      return <BookOpen className="h-5 w-5 text-[#90b4d8]" />;
    case 'scroll':
      return <ScrollText className="h-5 w-5 text-[#e2c27d]" />;
    case 'leaf':
      return <Leaf className="h-5 w-5 text-[#7fb88c]" />;
    case 'flask':
      return <FlaskConical className="h-5 w-5 text-[#b58dc9]" />;
    case 'key':
      return <Key className="h-5 w-5 text-[#d3b06b]" />;
    case 'compass':
      return <Compass className="h-5 w-5 text-[#c9a155]" />;
    default:
      return <Sparkles className="h-5 w-5 text-[#e5c17b]" />;
  }
}

export const InventoryPanel: React.FC = () => {
  const inventory = useGameStore((s) => s.inventory);
  const equippedWandId = useGameStore((s) => s.equippedWandId);
  const useItem = useGameStore((s) => s.useItem);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  const [filter, setFilter] = useState<ItemCategory | 'all'>('all');
  const [selected, setSelected] = useState<InventoryItem | null>(inventory[0] ?? null);

  const items = filter === 'all' ? inventory : inventory.filter((i) => i.category === filter);

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel flex max-h-[88vh] w-full max-w-4xl flex-col rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3.5">
          <div className="flex items-center gap-2.5">
            <Backpack className="h-5 w-5 text-[#c9a155]" />
            <h2 className="font-display text-xl font-bold tracking-wider text-[#e8d5a8]">Satchel &amp; Artifacts</h2>
          </div>
          <button onClick={() => setActivePanel('none')} className="rounded p-1.5 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilter(c.id)}
              className={`rounded border px-3 py-1 font-display text-[11px] tracking-wide transition ${
                filter === c.id
                  ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                  : 'border-[#4a3e30] bg-[#14110e] text-[#9f927d] hover:text-[#e8d5a8]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid flex-1 gap-4 overflow-hidden md:grid-cols-5">
          <div className="md:col-span-3 overflow-y-auto pr-1">
            {items.length === 0 ? (
              <div className="flex h-44 items-center justify-center rounded border border-dashed border-[#4a3e30] text-sm italic text-[#8e826f]">
                No artifacts in this compartment yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {items.map((item) => {
                  const isEquipped = item.id === equippedWandId;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelected(item)}
                      className={`flex flex-col items-start rounded border p-3 text-left transition ${
                        selected?.id === item.id
                          ? 'border-[#d3b06b] bg-[#c9a155]/15'
                          : 'parchment-card hover:border-[#8c6d32]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <ItemIcon icon={item.icon} />
                        <span className="rounded bg-[#120f0c] px-1.5 py-0.5 text-[10px] text-[#b4a487]">
                          x{item.quantity}
                        </span>
                      </div>
                      <div className="mt-2 line-clamp-2 font-display text-xs font-semibold text-[#ece2cc]">{item.name}</div>
                      {isEquipped && <span className="mt-1 text-[10px] italic text-[#7fb88c]">Bound &amp; Equipped</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="parchment-card md:col-span-2 flex flex-col justify-between rounded p-4">
            {selected ? (
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded border border-[#8c6d32]/45 bg-[#120f0c]">
                    <ItemIcon icon={selected.icon} />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#e8d5a8]">{selected.name}</h3>
                    <span className="text-[11px] italic uppercase tracking-wider text-[#b9934c]">{selected.rarity}</span>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#d6c8ad]">{selected.description}</p>
                {selected.stats && (
                  <div className="mt-3 space-y-1 border-t border-[#8c6d32]/25 pt-2.5 text-xs">
                    {Object.entries(selected.stats).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="text-[#8e826f]">{k}</span>
                        <span className="text-[#ece2cc]">{v}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm italic text-[#8e826f]">Select an item to inspect its history.</div>
            )}

            {selected && (selected.equippable || selected.usable) && (
              <button
                onClick={() => useItem(selected.id)}
                className="brass-btn mt-4 w-full rounded py-2 font-display text-xs font-bold uppercase tracking-widest"
              >
                {selected.equippable ? (selected.id === equippedWandId ? 'Equipped' : 'Equip Wand') : 'Use Item'}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
