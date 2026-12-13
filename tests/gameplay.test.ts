import assert from 'node:assert/strict';

const storageMap = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => storageMap.get(k) ?? null,
  setItem: (k: string, v: string) => void storageMap.set(k, v),
  removeItem: (k: string) => void storageMap.delete(k),
  clear: () => storageMap.clear(),
  key: (idx: number) => Array.from(storageMap.keys())[idx] ?? null,
  get length() {
    return storageMap.size;
  },
};

(globalThis as unknown as { performance: { now: () => number } }).performance = {
  now: () => Date.now(),
};

import { useGameStore, SAVE_STORAGE_KEY, WAND_CATALOG, SPELL_CATALOG } from '../src/core/game-state/useGameStore';
import { multiplayerService } from '../src/multiplayer/rooms/MultiplayerService';

async function runTests() {
  console.log('1. Character Creation & Chapter 1 Awakening...');
  const store = useGameStore.getState();
  store.updateCustomization({
    name: 'Lyra Thorne',
    hairStyle: 'braids',
    cloakColor: '#14532d',
    accessory: 'spectacles',
  });
  store.startNewGame();
  useGameStore.getState().endCinematic();

  useGameStore.getState().recordMysteriousEvent('evt_lanterns', 'obj_inspect_lanterns');
  useGameStore.getState().recordMysteriousEvent('evt_sundial', 'obj_inspect_sundial');
  useGameStore.getState().recordMysteriousEvent('evt_relic', 'obj_inspect_relic');
  useGameStore.getState().endCinematic();

  let state = useGameStore.getState();
  assert.equal(state.quests.find((q) => q.id === 'q_ch1_awakening')?.status, 'completed');
  assert.equal(state.quests.find((q) => q.id === 'q_ch1_envoy')?.status, 'active');

  console.log('2. Envoy Invitation & Chapter 2 Market + Wand + Spell Puzzle...');
  useGameStore.getState().setStoryFlag('received_invitation', true);
  useGameStore.getState().addItem('astrawick_invitation', 1);
  useGameStore.getState().completeQuestObjective('q_ch1_envoy', 'obj_speak_aurelia');
  useGameStore.getState().completeQuestObjective('q_ch1_envoy', 'obj_enter_waygate');

  useGameStore.getState().transitionToZone('magical_market', [0, 1.2, 18]);
  await new Promise((r) => setTimeout(r, 620));
  useGameStore.getState().endCinematic();

  useGameStore.getState().equipWand(WAND_CATALOG[0].id);
  useGameStore.getState().collectWorldObject('market_spellbook', 'primer_luminous_arts', 1);
  useGameStore.getState().selectSpell('lumis');
  assert.equal(useGameStore.getState().consumeManaAndStartCooldown('lumis'), true);
  useGameStore.getState().setStoryFlag('pedestal_illuminated', true);
  useGameStore.getState().completeQuestObjective('q_ch2_trial', 'obj_cast_lumis');
  useGameStore.getState().activateCrystal('crystal_west');
  useGameStore.getState().activateCrystal('crystal_center');
  useGameStore.getState().activateCrystal('crystal_east');
  assert.equal(useGameStore.getState().storyFlags.archive_gate_open, true);
  useGameStore.getState().completeDemo();
  await new Promise((r) => setTimeout(r, 620));
  useGameStore.getState().endCinematic();

  console.log('3. Chapter 3 Enchanted Express & Reparo...');
  state = useGameStore.getState();
  assert.equal(state.currentZone, 'enchanted_train');
  assert.equal(state.currentChapter, 3);
  useGameStore.getState().incrementQuestObjective('q_ch3_express', 'obj_meet_students', 2);
  useGameStore.getState().collectWorldObject('train_repair_folio', 'manual_restoration', 1);
  useGameStore.getState().collectWorldObject('train_conductors_key', 'conductors_key', 1);
  assert.ok(useGameStore.getState().unlockedSpells.includes('reparo'));
  useGameStore.getState().completeQuestObjective('q_ch3_express', 'obj_repair_coupling');
  assert.equal(useGameStore.getState().quests.find((q) => q.id === 'q_ch3_express')?.status, 'completed');

  console.log('4. Chapters 4 & 5 Astralwick Castle, Potion Brewing, Creatures & Classes...');
  useGameStore.getState().transitionToZone('astralwick_castle', [0, 1.2, 18]);
  await new Promise((r) => setTimeout(r, 620));
  useGameStore.getState().endCinematic();

  useGameStore.getState().completeQuestObjective('q_ch4_castle', 'obj_attend_ceremony');
  useGameStore.getState().completeQuestObjective('q_ch4_castle', 'obj_secret_passage');
  assert.equal(useGameStore.getState().currentChapter, 5);

  useGameStore.getState().unlockSpell('aegis');
  useGameStore.getState().unlockSpell('accio');
  useGameStore.getState().completeQuestObjective('q_ch5_lessons', 'obj_class_spells');
  useGameStore.getState().addItem('moonpetal_herb', 1);
  useGameStore.getState().addItem('sunflare_pollen', 1);
  assert.equal(useGameStore.getState().brewPotion('recipe_lumina'), true);
  assert.ok(useGameStore.getState().inventory.some((i) => i.id === 'potion_lumina'));
  useGameStore.getState().befriendCreature('lumina_moth');
  useGameStore.getState().befriendCreature('pebble_sprite');
  useGameStore.getState().completeQuestObjective('q_ch5_lessons', 'obj_class_flying');
  useGameStore.getState().completeQuestObjective('q_ch5_lessons', 'obj_class_history');

  state = useGameStore.getState();
  assert.equal(state.quests.find((q) => q.id === 'q_ch5_lessons')?.status, 'completed');
  assert.ok(state.unlockedSpells.includes('ventus'));

  console.log('5. Chapter 6 Forbidden Forest & Aegis Hazard Shielding...');
  useGameStore.getState().transitionToZone('forbidden_forest', [0, 1.2, 20]);
  await new Promise((r) => setTimeout(r, 620));
  useGameStore.getState().endCinematic();

  // Activate Aegis shield and verify damage is blocked
  useGameStore.getState().selectSpell('aegis');
  assert.equal(useGameStore.getState().consumeManaAndStartCooldown('aegis'), true);
  const hpBefore = useGameStore.getState().playerHealth;
  useGameStore.getState().damagePlayer(20);
  assert.equal(useGameStore.getState().playerHealth, hpBefore, 'Aegis must block hazard damage');

  useGameStore.getState().completeQuestObjective('q_ch6_forest', 'obj_clear_mist');
  useGameStore.getState().incrementQuestObjective('q_ch6_forest', 'obj_forest_clues', 2);
  useGameStore.getState().befriendCreature('sylvan_stag');
  useGameStore.getState().completeQuestObjective('q_ch6_forest', 'obj_rescue_stag');
  assert.equal(useGameStore.getState().quests.find((q) => q.id === 'q_ch6_forest')?.status, 'completed');

  console.log('6. Chapters 7 & 8 Hidden Chambers, Chess, Winged Key & Final Ending...');
  useGameStore.getState().transitionToZone('underground_chambers', [0, 1.2, 26]);
  await new Promise((r) => setTimeout(r, 620));
  useGameStore.getState().endCinematic();

  useGameStore.getState().completeQuestObjective('q_ch7_chambers', 'obj_chamber_door');
  useGameStore.getState().completeQuestObjective('q_ch7_chambers', 'obj_chamber_vines');
  useGameStore.getState().completeQuestObjective('q_ch7_chambers', 'obj_chamber_logic');
  useGameStore.getState().completeQuestObjective('q_ch7_chambers', 'obj_chamber_chess');
  useGameStore.getState().completeQuestObjective('q_ch7_chambers', 'obj_chamber_key');
  assert.equal(useGameStore.getState().quests.find((q) => q.id === 'q_ch7_chambers')?.status, 'completed');
  assert.equal(useGameStore.getState().currentChapter, 8);

  useGameStore.getState().completeQuestObjective('q_ch8_stone', 'obj_confront_malakor');
  useGameStore.getState().finishGame('ending_guardian');

  state = useGameStore.getState();
  assert.equal(state.screen, 'game_complete');
  assert.equal(state.endingUnlocked, 'ending_guardian');
  assert.equal(state.unlockedSpells.length, Object.keys(SPELL_CATALOG).length);

  console.log('7. Save Persistence & 6-Char Room Code Verification...');
  assert.ok(storageMap.has(SAVE_STORAGE_KEY));
  useGameStore.getState().setScreen('main_menu');
  assert.equal(useGameStore.getState().continueSavedGame(), true);
  assert.equal(useGameStore.getState().endingUnlocked, 'ending_guardian');

  const code = multiplayerService.generateRoomCode();
  assert.match(code, /^[A-Z0-9]{6}$/);

  console.log('\nALL FULL-CAMPAIGN (CHAPTERS 1-8) INTEGRATION CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
