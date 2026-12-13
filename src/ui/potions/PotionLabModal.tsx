import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Flame, FlaskConical, RotateCw, Sparkles, X } from 'lucide-react';
import { ITEM_CATALOG, POTION_RECIPES, useGameStore } from '../../core/game-state/useGameStore';
import { audioEngine } from '../../audio/AudioEngine';

export const PotionLabModal: React.FC = () => {
  const inventory = useGameStore((s) => s.inventory);
  const brewedPotions = useGameStore((s) => s.brewedPotions);
  const brewPotion = useGameStore((s) => s.brewPotion);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const pushToast = useGameStore((s) => s.pushToast);

  const [selectedRecipeId, setSelectedRecipeId] = useState(POTION_RECIPES[0].id);
  const [addedSteps, setAddedSteps] = useState<string[]>([]);
  const [heat, setHeat] = useState<'low' | 'medium' | 'high'>('low');
  const [stirs, setStirs] = useState(0);
  const [reactionMsg, setReactionMsg] = useState('Add ingredients in exact apothecary order to begin.');

  const recipe = POTION_RECIPES.find((r) => r.id === selectedRecipeId) ?? POTION_RECIPES[0];
  const getQty = (id: string) => inventory.find((i) => i.id === id)?.quantity ?? 0;

  const selectRecipe = (id: string) => {
    setSelectedRecipeId(id);
    setAddedSteps([]);
    setStirs(0);
    setHeat('low');
    setReactionMsg('Cauldron cleansed. Add reagents in the written order.');
  };

  const handleAddIngredient = (ingId: string) => {
    if (getQty(ingId) < 1) {
      setReactionMsg(`You carry no ${ITEM_CATALOG[ingId]?.name}. Gather some in the Castle or Courtyard.`);
      return;
    }
    const nextIdx = addedSteps.length;
    if (nextIdx >= recipe.ingredients.length) {
      setReactionMsg('Reagents complete—adjust flame and stir the cauldron.');
      return;
    }
    if (recipe.ingredients[nextIdx] !== ingId) {
      audioEngine.playUIClick();
      setAddedSteps([]);
      setStirs(0);
      setReactionMsg('Ashen smoke rises! Incorrect sequence—cauldron emptied.');
      return;
    }
    audioEngine.playChime(1.0 + nextIdx * 0.15);
    setAddedSteps([...addedSteps, ingId]);
    setReactionMsg(`${ITEM_CATALOG[ingId]?.name} dissolves cleanly into the brew.`);
  };

  const handleStir = () => {
    if (addedSteps.length < recipe.ingredients.length) {
      setReactionMsg('Add all required reagents before stirring.');
      return;
    }
    audioEngine.playUIClick();
    setStirs((n) => Math.min(recipe.stirCount, n + 1));
    setReactionMsg('Golden currents swirl beneath the ladle...');
  };

  const handleDistill = () => {
    if (addedSteps.length < recipe.ingredients.length) {
      setReactionMsg('Reagents are incomplete.');
      return;
    }
    if (heat !== recipe.targetHeat) {
      setReactionMsg(`Adjust burner flame to ${recipe.targetHeat.toUpperCase()} heat first.`);
      return;
    }
    if (stirs < recipe.stirCount) {
      setReactionMsg(`Stir ${recipe.stirCount - stirs} more time(s) before bottling.`);
      return;
    }
    const ok = brewPotion(recipe.id);
    if (ok) {
      audioEngine.playChime(1.4);
      setAddedSteps([]);
      setStirs(0);
      setReactionMsg(`Success! Bottled ${recipe.name} into your satchel.`);
      pushToast('Elixir Distilled!', `${recipe.name} stored in your satchel.`, 'item');
    }
  };

  const uniqueIngredients = ['moonpetal_herb', 'sunflare_pollen', 'crystal_dew', 'ember_root'];

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-panel max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#8c6d32]/35 pb-3.5">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 text-[#c9a155]" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#e8d5a8]">Alchemical Potion Laboratory</h2>
              <p className="text-xs italic text-[#b4a487]">Follow the apothecary manuscript step by step.</p>
            </div>
          </div>
          <button onClick={() => setActivePanel('none')} className="rounded p-1.5 text-[#9f927d] hover:text-[#f0e2c3]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {POTION_RECIPES.map((r) => {
            const done = brewedPotions.includes(r.id);
            return (
              <button
                key={r.id}
                onClick={() => selectRecipe(r.id)}
                className={`flex items-center gap-1.5 rounded border px-3 py-1.5 font-display text-xs transition ${
                  selectedRecipeId === r.id
                    ? 'border-[#d3b06b] bg-[#c9a155]/20 text-[#f4e7c8]'
                    : 'border-[#4a3e30] bg-[#14110e] text-[#b4a487] hover:border-[#8c6d32]'
                }`}
              >
                <span>{r.name}</span>
                <span className="text-[10px] italic text-[#8e826f]">({r.difficulty})</span>
                {done && <Check className="h-3.5 w-3.5 text-[#7fb88c]" />}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="parchment-card space-y-3 rounded p-4 text-xs">
            <div className="font-display font-bold uppercase tracking-widest text-[#d3b06b]">Manuscript Formula</div>
            <p className="text-sm italic text-[#d6c8ad]">{recipe.description}</p>
            <div className="space-y-1">
              {recipe.ingredients.map((ingId, idx) => {
                const added = idx < addedSteps.length;
                return (
                  <div
                    key={`${ingId}-${idx}`}
                    className={`flex items-center justify-between rounded px-2.5 py-1.5 ${
                      added ? 'bg-[#4d8c5a]/20 text-[#b7dfc0]' : 'bg-[#120f0c] text-[#dcd0b8]'
                    }`}
                  >
                    <span>
                      {idx + 1}. {ITEM_CATALOG[ingId]?.name}
                    </span>
                    <span className="text-[11px] italic">{added ? 'Dissolved' : `Owned: ${getQty(ingId)}`}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between rounded bg-[#120f0c] px-2.5 py-1.5 text-[#d6c8ad]">
              <span>Heat: <strong className="uppercase text-[#d3b06b]">{recipe.targetHeat}</strong></span>
              <span>Stirs: <strong className="text-[#e8d5a8]">{recipe.stirCount}</strong></span>
            </div>

            <div className="pt-2">
              <div className="mb-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-[#a8987c]">
                Add Reagent to Cauldron
              </div>
              <div className="grid grid-cols-2 gap-2">
                {uniqueIngredients.map((id) => (
                  <button
                    key={id}
                    onClick={() => handleAddIngredient(id)}
                    className="rounded border border-[#4a3e30] bg-[#14110e] px-2.5 py-2 text-left hover:border-[#c9a155]"
                  >
                    <div className="font-semibold text-[#ece2cc]">{ITEM_CATALOG[id]?.name}</div>
                    <div className="text-[10px] italic text-[#8e826f]">In Satchel: {getQty(id)}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="parchment-card flex flex-col justify-between rounded p-4 text-xs">
            <div className="flex flex-col items-center py-3">
              <div
                className="relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#3a3126] bg-[#120f0c] shadow-inner"
                style={{
                  boxShadow:
                    addedSteps.length > 0
                      ? `0 0 24px ${recipe.color}55, inset 0 0 18px ${recipe.color}77`
                      : undefined,
                }}
              >
                <Sparkles
                  className={`h-9 w-9 transition-transform ${stirs > 0 ? 'animate-spin' : ''}`}
                  style={{ color: addedSteps.length > 0 ? recipe.color : '#695d4c' }}
                />
              </div>
              <p className="mt-3 text-center text-sm italic text-[#e8d5a8]">{reactionMsg}</p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center gap-1 font-display text-[10px] uppercase tracking-wider text-[#b6a27e]">
                  <Flame className="h-3.5 w-3.5 text-[#c77532]" />
                  <span>Hearth Flame</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['low', 'medium', 'high'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setHeat(lvl)}
                      className={`rounded border py-1.5 font-display text-[11px] font-bold uppercase ${
                        heat === lvl
                          ? 'border-[#d3b06b] bg-[#c9a155]/25 text-[#f4e7c8]'
                          : 'border-[#3a3126] bg-[#14110e] text-[#8e826f]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleStir}
                  className="flex items-center justify-center gap-1.5 rounded border border-[#8c6d32]/60 bg-[#1f1a15] py-2.5 font-display text-xs font-bold text-[#e8d5a8] hover:border-[#d3b06b]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Stir ({stirs}/{recipe.stirCount})</span>
                </button>
                <button
                  onClick={handleDistill}
                  className="brass-btn flex items-center justify-center gap-1.5 rounded py-2.5 font-display text-xs font-bold uppercase tracking-wider"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>Distill</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
