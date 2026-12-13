import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Backpack, BookOpen, Compass, FlaskConical, Key, Leaf, ScrollText, Sparkles, Wand2, X } from 'lucide-react';
import { InventoryItem, ItemCategory } from '../../core/game-state/types';
import { useGameStore } from '../../core/game-state/useGameStore';

const CATEGORIES: { id: ItemCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'wands', label: 'Wands' },
  { id: 'spellbooks', label: 'Spellbooks' },
  { id: 'potions', label: 'Potions' },
  { id: 'ingredients', label: 'Ingredients' },
  { id: 'magical_objects', label: 'Objects' },
  { id: 'collectibles', label: 'Collectibles' },
  { id: 'quest_items', label: 'Quest Items' },
];

function ItemIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'wand':
      return <Wand2 className="h-5 w-5 text-amber-300" />;
    case 'book':
      return <BookOpen className="h-5 w-5 text-sky-300" />;
    case 'scroll':
      return <ScrollText className="h-5 w-5 text-amber-200" />;
    case 'leaf':
      return <Leaf className="h-5 w-5 text-emerald-300" />;
    case 'flask':
      return <FlaskConical className="h-5 w-5 text-purple-300" />;
    case 'key':
      return <Key className="h-5 w-5 text-yellow-300" />;
    case 'compass':
      return <Compass className="h-5 w-5 text-amber-400" />;
    default:
      return <Sparkles className="h-5 w-5 text-yellow-300" />;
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
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-amber-400/35 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <Backpack className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-xl font-bold text-amber-100">Satchel &amp; Artifacts</h2>
          </div>
          <button
            onClick={() => setActivePanel('none')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setFilter(c.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                filter === c.id
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                  : 'bg-slate-950/60 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid flex-1 gap-4 overflow-hidden md:grid-cols-5">
          {/* Item Grid */}
          <div className="md:col-span-3 overflow-y-auto pr-1">
            {items.length === 0 ? (
              <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-500">
                No items in this category yet. Explore the world to gather artifacts!
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {items.map((item) => {
                  const isEquipped = item.id === equippedWandId;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelected(item)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                        selected?.id === item.id
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-slate-800 bg-slate-950/75 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <ItemIcon icon={item.icon} />
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                          x{item.quantity}
                        </span>
                      </div>
                      <div className="mt-2 line-clamp-2 text-xs font-semibold text-amber-100">{item.name}</div>
                      {isEquipped && (
                        <span className="mt-1 text-[10px] font-bold uppercase text-emerald-400">Equipped</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inspector Pane */}
          <div className="md:col-span-2 flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/80 p-4">
            {selected ? (
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/30 bg-slate-900">
                    <ItemIcon icon={selected.icon} />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-amber-100">{selected.name}</h3>
                    <span className="text-[10px] uppercase tracking-wider text-sky-300">{selected.rarity}</span>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">{selected.description}</p>
                {selected.stats && (
                  <div className="mt-3 space-y-1 border-t border-slate-800 pt-2.5 text-[11px]">
                    {Object.entries(selected.stats).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="text-slate-500">{k}</span>
                        <span className="text-slate-200">{v}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-slate-500">Select an item to inspect its lore and properties.</div>
            )}

            {selected && (selected.equippable || selected.usable) && (
              <button
                onClick={() => useItem(selected.id)}
                className="mt-4 w-full rounded-lg bg-amber-500 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-amber-400"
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
