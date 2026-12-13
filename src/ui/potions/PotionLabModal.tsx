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
  const [reactionMsg, setReactionMsg] = useState('Select ingredients in exact recipe order to begin brewing.');

  const recipe = POTION_RECIPES.find((r) => r.id === selectedRecipeId) ?? POTION_RECIPES[0];

  const getQty = (id: string) => inventory.find((i) => i.id === id)?.quantity ?? 0;

  const selectRecipe = (id: string) => {
    setSelectedRecipeId(id);
    setAddedSteps([]);
    setStirs(0);
    setHeat('low');
    setReactionMsg('Cauldron rinsed! Add ingredients in the recipe order.');
  };

  const handleAddIngredient = (ingId: string) => {
    if (getQty(ingId) < 1) {
      setReactionMsg(`You have no ${ITEM_CATALOG[ingId]?.name} in your satchel. Gather some in the Courtyard or Lab!`);
      return;
    }
    const nextIdx = addedSteps.length;
    if (nextIdx >= recipe.ingredients.length) {
      setReactionMsg('All ingredients are in the cauldron—adjust heat and stir!');
      return;
    }
    if (recipe.ingredients[nextIdx] !== ingId) {
      audioEngine.playUIClick();
      setAddedSteps([]);
      setStirs(0);
      setReactionMsg('Purple smoke puffs out! Wrong sequence—cauldron reset.');
      return;
    }
    audioEngine.playChime(1.0 + nextIdx * 0.15);
    setAddedSteps([...addedSteps, ingId]);
    setReactionMsg(`${ITEM_CATALOG[ingId]?.name} dissolves cleanly into the simmering liquid.`);
  };

  const handleStir = () => {
    if (addedSteps.length < recipe.ingredients.length) {
      setReactionMsg('Add all required ingredients before stirring!');
      return;
    }
    audioEngine.playUIClick();
    setStirs((n) => Math.min(recipe.stirCount, n + 1));
    setReactionMsg('Golden ripples swirl through the cauldron...');
  };

  const handleDistill = () => {
    if (addedSteps.length < recipe.ingredients.length) {
      setReactionMsg('Ingredients are incomplete.');
      return;
    }
    if (heat !== recipe.targetHeat) {
      setReactionMsg(`Adjust cauldron flame to ${recipe.targetHeat.toUpperCase()} heat first!`);
      return;
    }
    if (stirs < recipe.stirCount) {
      setReactionMsg(`Stir ${recipe.stirCount - stirs} more time(s) to bind the draught!`);
      return;
    }
    const ok = brewPotion(recipe.id);
    if (ok) {
      audioEngine.playChime(1.4);
      setAddedSteps([]);
      setStirs(0);
      setReactionMsg(`Success! Distilled ${recipe.name} into your satchel.`);
      pushToast('Potion Brewed!', `${recipe.name} added to your inventory.`, 'item');
    }
  };

  const uniqueIngredients = ['moonpetal_herb', 'sunflare_pollen', 'crystal_dew', 'ember_root'];

  return (
    <div
      data-ui-interactive="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md pointer-events-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-emerald-400/40 bg-slate-900/95 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 text-emerald-300" />
            <div>
              <h2 className="font-display text-xl font-bold text-amber-100">Alchemical Potion Laboratory</h2>
              <p className="text-xs text-slate-400">Add ingredients in sequence, set burner heat, stir, and distill.</p>
            </div>
          </div>
          <button
            onClick={() => setActivePanel('none')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Recipe Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {POTION_RECIPES.map((r) => {
            const done = brewedPotions.includes(r.id);
            return (
              <button
                key={r.id}
                onClick={() => selectRecipe(r.id)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  selectedRecipeId === r.id
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span>{r.name}</span>
                <span className="text-[10px] text-slate-400">({r.difficulty})</span>
                {done && <Check className="h-3.5 w-3.5 text-emerald-400" />}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {/* Left: Recipe & Ingredient Shelf */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs">
            <div className="font-bold uppercase tracking-wider text-amber-300">Recipe Formula</div>
            <p className="text-slate-300">{recipe.description}</p>
            <div className="space-y-1">
              {recipe.ingredients.map((ingId, idx) => {
                const added = idx < addedSteps.length;
                return (
                  <div
                    key={`${ingId}-${idx}`}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 ${
                      added ? 'bg-emerald-500/20 text-emerald-200' : 'bg-slate-900 text-slate-300'
                    }`}
                  >
                    <span>
                      {idx + 1}. {ITEM_CATALOG[ingId]?.name}
                    </span>
                    <span className="text-[10px]">{added ? 'Added' : `Owned: ${getQty(ingId)}`}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between rounded-lg bg-slate-900 px-2.5 py-1.5 text-slate-300">
              <span>Required Heat: <strong className="uppercase text-amber-300">{recipe.targetHeat}</strong></span>
              <span>Stirs: <strong className="text-sky-300">{recipe.stirCount}</strong></span>
            </div>

            <div className="pt-2">
              <div className="mb-1.5 font-bold uppercase tracking-wider text-slate-400">Add Ingredient to Cauldron</div>
              <div className="grid grid-cols-2 gap-2">
                {uniqueIngredients.map((id) => (
                  <button
                    key={id}
                    onClick={() => handleAddIngredient(id)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-left hover:border-emerald-400"
                  >
                    <div className="font-semibold text-amber-100">{ITEM_CATALOG[id]?.name}</div>
                    <div className="text-[10px] text-slate-400">In Satchel: {getQty(id)}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Animated Cauldron Controls */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs">
            <div className="flex flex-col items-center py-3">
              <div
                className="relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-slate-700 bg-slate-900 shadow-inner"
                style={{
                  boxShadow:
                    addedSteps.length > 0
                      ? `0 0 28px ${recipe.color}66, inset 0 0 18px ${recipe.color}88`
                      : undefined,
                }}
              >
                <Sparkles
                  className={`h-10 w-10 transition-transform ${stirs > 0 ? 'animate-spin' : ''}`}
                  style={{ color: addedSteps.length > 0 ? recipe.color : '#64748b' }}
                />
              </div>
              <p className="mt-3 text-center text-xs text-amber-100">{reactionMsg}</p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center gap-1 font-semibold text-slate-300">
                  <Flame className="h-3.5 w-3.5 text-orange-400" />
                  <span>Cauldron Flame</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['low', 'medium', 'high'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setHeat(lvl)}
                      className={`rounded-lg border py-1.5 font-bold uppercase ${
                        heat === lvl
                          ? 'border-orange-400 bg-orange-500/25 text-orange-100'
                          : 'border-slate-800 bg-slate-900 text-slate-400'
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
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 py-2.5 font-bold text-sky-100 hover:bg-sky-500/25"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>Stir ({stirs}/{recipe.stirCount})</span>
                </button>
                <button
                  onClick={handleDistill}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2.5 font-bold text-slate-950 hover:from-emerald-400 hover:to-teal-400"
                >
                  <FlaskConical className="h-4 w-4" />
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
