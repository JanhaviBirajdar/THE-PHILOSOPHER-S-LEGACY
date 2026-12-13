import assert from 'node:assert/strict';

// Minimal browser globals shim for Node test execution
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
  console.log('1. Testing Character Customization & New Game Initialization...');
  const store = useGameStore.getState();
  store.updateCustomization({
    name: 'Lyra Thorne',
    hairStyle: 'braids',
    cloakColor: '#14532d',
    accessory: 'spectacles',
  });
  store.startNewGame();

  let state = useGameStore.getState();
  assert.equal(state.screen, 'playing');
  assert.equal(state.currentChapter, 1);
  assert.equal(state.currentZone, 'mysterious_home');
  assert.equal(state.customization.name, 'Lyra Thorne');
  assert.equal(state.cinematic?.id, 'ch1_opening');
  state.endCinematic();

  console.log('2. Testing Chapter 1 Mysterious Events & Quest Chaining...');
  state.recordMysteriousEvent('evt_lanterns', 'obj_inspect_lanterns');
  state.recordMysteriousEvent('evt_sundial', 'obj_inspect_sundial');
  state.recordMysteriousEvent('evt_relic', 'obj_inspect_relic');

  state = useGameStore.getState();
  const q1 = state.quests.find((q) => q.id === 'q_ch1_awakening');
  const q1Envoy = state.quests.find((q) => q.id === 'q_ch1_envoy');
  assert.equal(q1?.status, 'completed', 'Awakening quest should complete after 3 anomalies');
  assert.equal(q1Envoy?.status, 'active', 'Envoy quest should unlock automatically');
  assert.equal(state.cinematic?.id, 'aurelia_arrival', 'Envoy arrival cinematic should trigger');
  state.endCinematic();

  console.log('3. Testing Envoy Aurelia Dialogue & Invitation Grant...');
  state.startDialogue({
    npcId: 'aurelia',
    currentNodeId: 'start',
    nodes: {
      start: {
        id: 'start',
        speaker: 'Envoy Aurelia Vance',
        text: 'Greetings',
        choices: [{ id: 'c1', label: 'Tell me more', nextNodeId: 'grant', effect: { affinityNpc: 'aurelia', affinityDelta: 1 } }],
      },
      grant: {
        id: 'grant',
        speaker: 'Envoy Aurelia Vance',
        text: 'Take this',
        onEnterAction: 'grant_invitation',
        nextNodeId: null,
      },
    },
  });
  useGameStore.getState().advanceDialogue('c1');
  state = useGameStore.getState();
  assert.equal(state.storyFlags.received_invitation, true);
  assert.ok(state.inventory.some((i) => i.id === 'astrawick_invitation'));
  assert.equal(state.npcAffinity.aurelia, 1);
  useGameStore.getState().advanceDialogue();

  console.log('4. Testing Zone Transition to Lanternwick Market...');
  useGameStore.getState().completeQuestObjective('q_ch1_envoy', 'obj_enter_waygate');
  useGameStore.getState().transitionToZone('magical_market', [0, 1.2, 18]);
  await new Promise((r) => setTimeout(r, 650));

  state = useGameStore.getState();
  assert.equal(state.currentZone, 'magical_market');
  assert.equal(state.currentChapter, 2);
  assert.ok(state.unlockedZones.includes('magical_market'));
  state.endCinematic();

  console.log('5. Testing Wand Selection & Spellbook Unlock...');
  useGameStore.getState().equipWand(WAND_CATALOG[0].id);
  useGameStore.getState().collectWorldObject('market_spellbook', 'primer_luminous_arts', 1);

  state = useGameStore.getState();
  assert.equal(state.equippedWandId, WAND_CATALOG[0].id);
  assert.ok(state.unlockedSpells.includes('lumis'));
  assert.ok(state.unlockedSpells.includes('kinetis'));
  assert.equal(state.quests.find((q) => q.id === 'q_ch2_supplies')?.status, 'completed');
  assert.equal(state.quests.find((q) => q.id === 'q_ch2_trial')?.status, 'active');

  console.log('6. Testing Spellcasting & First Puzzle (Archive Gate)...');
  useGameStore.getState().selectSpell('lumis');
  const lumisCastOk = useGameStore.getState().consumeManaAndStartCooldown('lumis');
  assert.equal(lumisCastOk, true);
  assert.equal(useGameStore.getState().playerMana, 100 - SPELL_CATALOG.lumis.manaCost);

  useGameStore.getState().setStoryFlag('pedestal_illuminated', true);
  useGameStore.getState().completeQuestObjective('q_ch2_trial', 'obj_cast_lumis');

  useGameStore.getState().selectSpell('kinetis');
  const kinetisCastOk = useGameStore.getState().consumeManaAndStartCooldown('kinetis');
  assert.equal(kinetisCastOk, true);

  useGameStore.getState().activateCrystal('crystal_west');
  useGameStore.getState().activateCrystal('crystal_center');
  useGameStore.getState().activateCrystal('crystal_east');

  state = useGameStore.getState();
  assert.equal(state.storyFlags.archive_gate_open, true);
  useGameStore.getState().completeDemo();

  state = useGameStore.getState();
  assert.equal(state.screen, 'demo_complete');
  assert.equal(state.storyFlags.demo_completed, true);

  console.log('7. Testing Save Persistence Across Simulated Refresh...');
  useGameStore.getState().saveGame(true, [1, 1.2, -18]);
  assert.ok(storageMap.has(SAVE_STORAGE_KEY), 'Save data must exist in localStorage');
  // Reset in-memory state and reload from storage
  useGameStore.getState().setScreen('main_menu');
  const loaded = useGameStore.getState().continueSavedGame();
  assert.equal(loaded, true);
  state = useGameStore.getState();
  assert.equal(state.customization.name, 'Lyra Thorne');
  assert.equal(state.currentChapter, 2);
  assert.equal(state.equippedWandId, WAND_CATALOG[0].id);

  console.log('8. Testing Multiplayer Room Code Generator...');
  const code = multiplayerService.generateRoomCode();
  assert.match(code, /^AST-[A-Z0-9]{4}$/);

  console.log('\nALL 8 GAMEPLAY INTEGRATION CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
