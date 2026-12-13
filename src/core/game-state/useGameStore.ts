import { create } from 'zustand';
import {
  ActiveDialogue,
  CinematicState,
  GameSaveData,
  GameScreen,
  GameSettings,
  InventoryItem,
  PlayerCustomization,
  PlayerRuntimeTelemetry,
  QuestDefinition,
  SpellDefinition,
  SpellId,
  WandDefinition,
  ZoneId,
} from './types';
import { eventBus } from '../event-system/EventBus';

export const SAVE_STORAGE_KEY = 'philosophers_legacy_save_v1';
export const SETTINGS_STORAGE_KEY = 'philosophers_legacy_settings_v1';

export const WAND_CATALOG: WandDefinition[] = [
  {
    id: 'wand_silverwood',
    name: 'Silverwood & Dawn-Plume',
    wood: 'Silverwood',
    core: 'Phoenix Dawn-Plume',
    length: '11.5 inches',
    flexibility: 'Supple & Harmonic',
    color: '#d8c39a',
    trailColor: '#fbbf24',
    description: 'Warm, luminous resonance tuned to illumination and protective charms.',
  },
  {
    id: 'wand_elder_quartz',
    name: 'Starlight Elder & Celestial Quartz',
    wood: 'Starlight Elder',
    core: 'Astral Quartz Shard',
    length: '12.25 inches',
    flexibility: 'Unbending Precision',
    color: '#6e7f91',
    trailColor: '#38bdf8',
    description: 'Channeling crisp azure arcana, favored by scholars of levitation and runic locks.',
  },
  {
    id: 'wand_blackthorn',
    name: 'Blackthorn & Ember-Heart',
    wood: 'Charred Blackthorn',
    core: 'Salamander Ember-Heart',
    length: '10.75 inches',
    flexibility: 'Springy & Bold',
    color: '#3b2c2a',
    trailColor: '#f97316',
    description: 'Fierce kinetic focus that amplifies force pulses and brave spellwork.',
  },
  {
    id: 'wand_moonash',
    name: 'Moon-Ash & Willow-Thread',
    wood: 'Moon-Ash',
    core: 'Forest Willow-Thread',
    length: '12 inches',
    flexibility: 'Whippy & Balanced',
    color: '#b8c4b0',
    trailColor: '#34d399',
    description: 'Attuned to living essence, nature mysteries, and gentle restoration.',
  },
];

export const SPELL_CATALOG: Record<SpellId, SpellDefinition> = {
  lumis: {
    id: 'lumis',
    name: 'Lumis',
    incantation: 'Lumis Aeterna',
    description: 'Projects a radiant orb of starlight to illuminate dark shrines and reveal hidden runes.',
    color: '#fde047',
    secondaryColor: '#f59e0b',
    cooldown: 0.9,
    manaCost: 8,
    keyHint: '1',
    unlocked: false,
  },
  kinetis: {
    id: 'kinetis',
    name: 'Kinetis',
    incantation: 'Kinetis Levitas',
    description: 'Launches an arcane force bolt that activates resonance crystals and levitates runic keystones.',
    color: '#38bdf8',
    secondaryColor: '#818cf8',
    cooldown: 0.7,
    manaCost: 12,
    keyHint: '2',
    unlocked: false,
  },
  reparo: {
    id: 'reparo',
    name: 'Reparo',
    incantation: 'Reparo Antiqua',
    description: 'Mends fractured stone bridges and ancient clockwork mechanisms.',
    color: '#34d399',
    secondaryColor: '#10b981',
    cooldown: 1.5,
    manaCost: 15,
    keyHint: '3',
    unlocked: false,
  },
  aegis: {
    id: 'aegis',
    name: 'Aegis',
    incantation: 'Aegis Ward',
    description: 'Summons a shimmering spherical barrier against hazards.',
    color: '#c084fc',
    secondaryColor: '#a855f7',
    cooldown: 3.0,
    manaCost: 20,
    keyHint: '4',
    unlocked: false,
  },
  ventus: {
    id: 'ventus',
    name: 'Ventus',
    incantation: 'Ventus Gale',
    description: 'Conjures a directional gust to spin windmills and clear mist.',
    color: '#67e8f9',
    secondaryColor: '#22d3ee',
    cooldown: 1.8,
    manaCost: 14,
    keyHint: '5',
    unlocked: false,
  },
  accio: {
    id: 'accio',
    name: 'Accio',
    incantation: 'Accio Tether',
    description: 'Draws distant magical collectibles and keystones toward your hand.',
    color: '#fb7185',
    secondaryColor: '#f43f5e',
    cooldown: 1.2,
    manaCost: 10,
    keyHint: '6',
    unlocked: false,
  },
};

export const ITEM_CATALOG: Record<string, Omit<InventoryItem, 'quantity'>> = {
  astrawick_invitation: {
    id: 'astrawick_invitation',
    name: 'Astralwick Academy Invitation',
    category: 'quest_items',
    description: 'A heavy parchment letter sealed in crimson wax bearing the golden astrolabe crest of Astralwick Academy.',
    rarity: 'legendary',
    icon: 'scroll',
  },
  primer_luminous_arts: {
    id: 'primer_luminous_arts',
    name: 'Primer of Luminous Arts',
    category: 'spellbooks',
    description: 'An introductory grimoire detailing the Lumis illumination charm and Kinetis force invocation.',
    rarity: 'rare',
    icon: 'book',
  },
  starlight_shard: {
    id: 'starlight_shard',
    name: 'Starlight Shard',
    category: 'collectibles',
    description: 'A crystallized mote of fallen starlight humming with ancient alchemy.',
    rarity: 'uncommon',
    icon: 'sparkles',
  },
  moonpetal_herb: {
    id: 'moonpetal_herb',
    name: 'Moonpetal Sprig',
    category: 'ingredients',
    description: 'Silvery nocturnal flora prized by apothecaries for calming draughts.',
    rarity: 'common',
    icon: 'leaf',
  },
  brass_astrolabe_charm: {
    id: 'brass_astrolabe_charm',
    name: 'Pocket Astrolabe',
    category: 'magical_objects',
    description: 'Its miniature rings spin toward nearby arcane anomalies.',
    rarity: 'rare',
    icon: 'compass',
    usable: true,
  },
};

export function createInitialQuests(): QuestDefinition[] {
  return [
    {
      id: 'q_ch1_awakening',
      chapter: 1,
      title: 'Whispers in the Garden',
      description: 'Strange phenomena stir around Bramblewood Cottage. Investigate the three magical anomalies in the yard.',
      status: 'active',
      objectives: [
        { id: 'obj_inspect_lanterns', description: 'Inspect the levitating porch lanterns', completed: false },
        { id: 'obj_inspect_sundial', description: 'Read the glowing rune on the garden sundial', completed: false },
        { id: 'obj_inspect_relic', description: 'Touch the humming relic chest by the old oak', completed: false },
      ],
    },
    {
      id: 'q_ch1_envoy',
      chapter: 1,
      title: 'The Midnight Envoy',
      description: 'Speak with Envoy Aurelia Vance at the garden gate and step through the Moonstone Waygate to Lanternwick Market.',
      status: 'locked',
      objectives: [
        { id: 'obj_speak_aurelia', description: 'Receive the invitation from Envoy Aurelia', completed: false },
        { id: 'obj_enter_waygate', description: 'Step through the Moonstone Waygate', completed: false },
      ],
    },
    {
      id: 'q_ch2_supplies',
      chapter: 2,
      title: 'Tools of the Craft',
      description: 'Explore Lanternwick Market, choose your bound wand at Vespera\'s Fine Wands, and collect the Primer of Luminous Arts.',
      status: 'locked',
      objectives: [
        { id: 'obj_choose_wand', description: 'Select your wand from Vespera\'s Wand Shop', completed: false },
        { id: 'obj_collect_spellbook', description: 'Collect the Primer of Luminous Arts', completed: false },
      ],
    },
    {
      id: 'q_ch2_trial',
      chapter: 2,
      title: 'The Sealed Archive Gate',
      description: 'Cast Lumis to reveal the shadowed rune pedestal, then strike all 3 Resonance Crystals with Kinetis to unseal the Archive Gate.',
      status: 'locked',
      objectives: [
        { id: 'obj_cast_lumis', description: 'Illuminate the Shadowed Pedestal using Lumis (1 + F)', completed: false },
        { id: 'obj_activate_crystals', description: 'Resonate the 3 Arcane Crystals using Kinetis (2 + F)', completed: false, currentCount: 0, targetCount: 3 },
        { id: 'obj_pass_gate', description: 'Walk through the unsealed Archive Gate', completed: false },
      ],
    },
    {
      id: 'q_side_shards',
      chapter: 1,
      title: 'Fallen Starlight',
      description: 'Gather glowing Starlight Shards scattered across Bramblewood and Lanternwick Market.',
      isSideQuest: true,
      status: 'active',
      objectives: [
        { id: 'obj_collect_shards', description: 'Collect Starlight Shards', completed: false, currentCount: 0, targetCount: 5 },
      ],
    },
  ];
}

export const DEFAULT_CUSTOMIZATION: PlayerCustomization = {
  name: 'Rowan Ashford',
  skinTone: '#e8be9e',
  hairStyle: 'swept',
  hairColor: '#2c1d18',
  outfitStyle: 'scholar',
  cloakColor: '#1e3a5f',
  accessory: 'scarf',
};

export const DEFAULT_SETTINGS: GameSettings = {
  quality: 'medium',
  masterVolume: 0.75,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  cameraDistance: 5.2,
  cameraSensitivity: 1.0,
  showMobileControls: 'auto',
  invertY: false,
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SETTINGS;
}

export function readSavedGame(): GameSaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSaveData;
    if (!parsed || typeof parsed.currentChapter !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export type ActivePanel = 'none' | 'inventory' | 'journal' | 'map' | 'pause' | 'settings' | 'howto' | 'wand_shop' | 'multiplayer' | 'spell_wheel';

interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'info' | 'quest' | 'spell' | 'item';
}

interface GameStoreState {
  screen: GameScreen;
  activePanel: ActivePanel;
  currentChapter: number;
  currentZone: ZoneId;
  unlockedZones: ZoneId[];
  customization: PlayerCustomization;
  equippedWandId: string | null;
  unlockedSpells: SpellId[];
  selectedSpell: SpellId;
  spellCooldowns: Record<SpellId, number>;
  inventory: InventoryItem[];
  quests: QuestDefinition[];
  storyFlags: Record<string, boolean>;
  npcAffinity: Record<string, number>;
  discoveredEvents: string[];
  activatedCrystals: string[];
  collectedIds: string[];
  playerHealth: number;
  playerMana: number;
  spawnPosition: [number, number, number];
  interactionPrompt: { id: string; label: string } | null;
  activeDialogue: ActiveDialogue | null;
  cinematic: CinematicState | null;
  toasts: ToastMessage[];
  settings: GameSettings;
  hasSaveFile: boolean;
  isTransitioningZone: boolean;
  lastSavedAt: number | null;

  // Mutable ref-friendly telemetry snapshot updated at low frequency for mini-map
  playerTelemetry: PlayerRuntimeTelemetry;

  // Actions
  setScreen: (screen: GameScreen) => void;
  setActivePanel: (panel: ActivePanel) => void;
  togglePanel: (panel: ActivePanel) => void;
  updateCustomization: (patch: Partial<PlayerCustomization>) => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  startNewGame: () => void;
  continueSavedGame: () => boolean;
  saveGame: (manual?: boolean, currentPos?: [number, number, number]) => void;
  transitionToZone: (zone: ZoneId, spawnPos: [number, number, number]) => void;

  setInteractionPrompt: (prompt: { id: string; label: string } | null) => void;
  startDialogue: (dialogue: ActiveDialogue) => void;
  advanceDialogue: (choiceId?: string) => void;
  closeDialogue: () => void;
  startCinematic: (cinematic: Omit<CinematicState, 'active'>) => void;
  endCinematic: () => void;

  recordMysteriousEvent: (eventId: string, objectiveId: string) => void;
  equipWand: (wandId: string) => void;
  unlockSpell: (spellId: SpellId) => void;
  selectSpell: (spellId: SpellId) => void;
  consumeManaAndStartCooldown: (spellId: SpellId) => boolean;
  regenMana: (delta: number) => void;
  addItem: (itemId: string, quantity?: number) => void;
  useItem: (itemId: string) => void;
  collectWorldObject: (worldObjId: string, itemId: string, quantity?: number) => void;
  activateCrystal: (crystalId: string) => void;
  setStoryFlag: (flag: string, value?: boolean) => void;
  completeQuestObjective: (questId: string, objectiveId: string) => void;
  completeDemo: () => void;
  pushToast: (title: string, subtitle?: string, kind?: ToastMessage['kind']) => void;
  dismissToast: (id: string) => void;
  setPlayerTelemetry: (telemetry: PlayerRuntimeTelemetry) => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'main_menu',
  activePanel: 'none',
  currentChapter: 1,
  currentZone: 'mysterious_home',
  unlockedZones: ['mysterious_home'],
  customization: { ...DEFAULT_CUSTOMIZATION },
  equippedWandId: null,
  unlockedSpells: [],
  selectedSpell: 'lumis',
  spellCooldowns: { lumis: 0, kinetis: 0, reparo: 0, aegis: 0, ventus: 0, accio: 0 },
  inventory: [],
  quests: createInitialQuests(),
  storyFlags: {},
  npcAffinity: { aurelia: 0, vespera: 0 },
  discoveredEvents: [],
  activatedCrystals: [],
  collectedIds: [],
  playerHealth: 100,
  playerMana: 100,
  spawnPosition: [0, 1.2, 6],
  interactionPrompt: null,
  activeDialogue: null,
  cinematic: null,
  toasts: [],
  settings: loadInitialSettings(),
  hasSaveFile: Boolean(readSavedGame()),
  isTransitioningZone: false,
  lastSavedAt: null,
  playerTelemetry: { x: 0, y: 0, z: 6, yaw: 0, state: 'idle' },

  setScreen: (screen) => set({ screen, activePanel: 'none' }),

  setActivePanel: (panel) => set({ activePanel: panel }),

  togglePanel: (panel) =>
    set((s) => ({
      activePanel: s.activePanel === panel ? 'none' : panel,
    })),

  updateCustomization: (patch) =>
    set((s) => ({
      customization: { ...s.customization, ...patch },
    })),

  updateSettings: (patch) =>
    set((s) => {
      const next = { ...s.settings, ...patch };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { settings: next };
    }),

  startNewGame: () => {
    const freshQuests = createInitialQuests();
    set({
      screen: 'playing',
      activePanel: 'none',
      currentChapter: 1,
      currentZone: 'mysterious_home',
      unlockedZones: ['mysterious_home'],
      equippedWandId: null,
      unlockedSpells: [],
      selectedSpell: 'lumis',
      spellCooldowns: { lumis: 0, kinetis: 0, reparo: 0, aegis: 0, ventus: 0, accio: 0 },
      inventory: [],
      quests: freshQuests,
      storyFlags: {},
      npcAffinity: { aurelia: 0, vespera: 0 },
      discoveredEvents: [],
      activatedCrystals: [],
      collectedIds: [],
      playerHealth: 100,
      playerMana: 100,
      spawnPosition: [0, 1.2, 6],
      interactionPrompt: null,
      activeDialogue: null,
      cinematic: {
        active: true,
        id: 'ch1_opening',
        title: 'Chapter I: The Mysterious Invitation',
        subtitle: 'Dusk settles over Bramblewood Cottage. Tonight, ordinary air shimmers with hidden magic...',
        cameraPos: [9, 6.5, 14],
        cameraLookAt: [0, 2, 0],
        duration: 4.5,
      },
    });
    setTimeout(() => {
      get().saveGame(false, [0, 1.2, 6]);
    }, 100);
  },

  continueSavedGame: () => {
    const saved = readSavedGame();
    if (!saved) return false;
    set({
      screen: 'playing',
      activePanel: 'none',
      currentChapter: saved.currentChapter,
      currentZone: saved.currentZone,
      unlockedZones: saved.unlockedZones,
      customization: saved.customization,
      equippedWandId: saved.equippedWandId,
      unlockedSpells: saved.unlockedSpells,
      selectedSpell: saved.selectedSpell,
      inventory: saved.inventory,
      quests: saved.quests,
      storyFlags: saved.storyFlags,
      npcAffinity: saved.npcAffinity,
      discoveredEvents: saved.discoveredEvents,
      activatedCrystals: saved.activatedCrystals,
      collectedIds: saved.collectedIds,
      playerHealth: saved.playerHealth,
      playerMana: saved.playerMana,
      spawnPosition: saved.playerPosition,
      interactionPrompt: null,
      activeDialogue: null,
      cinematic: null,
      lastSavedAt: saved.timestamp,
    });
    get().pushToast('Adventure Resumed', `Loaded ${saved.customization.name} — Chapter ${saved.currentChapter}`, 'info');
    return true;
  },

  saveGame: (manual = false, currentPos) => {
    const s = get();
    const pos = currentPos ?? [s.playerTelemetry.x, Math.max(1, s.playerTelemetry.y), s.playerTelemetry.z];
    const data: GameSaveData = {
      version: 1,
      timestamp: Date.now(),
      currentChapter: s.currentChapter,
      currentZone: s.currentZone,
      unlockedZones: s.unlockedZones,
      customization: s.customization,
      equippedWandId: s.equippedWandId,
      unlockedSpells: s.unlockedSpells,
      selectedSpell: s.selectedSpell,
      inventory: s.inventory,
      quests: s.quests,
      storyFlags: s.storyFlags,
      npcAffinity: s.npcAffinity,
      discoveredEvents: s.discoveredEvents,
      activatedCrystals: s.activatedCrystals,
      collectedIds: s.collectedIds,
      playerHealth: s.playerHealth,
      playerMana: s.playerMana,
      playerPosition: pos,
    };
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
      set({ hasSaveFile: true, lastSavedAt: data.timestamp });
      eventBus.emit('save:triggered', { manual, timestamp: data.timestamp });
      if (manual) {
        s.pushToast('Progress Saved', 'Checkpoint recorded to local archive.', 'info');
      }
    } catch {
      // ignore storage quota errors
    }
  },

  transitionToZone: (zone, spawnPos) => {
    const prev = get().currentZone;
    set({ isTransitioningZone: true, activePanel: 'none', interactionPrompt: null });
    setTimeout(() => {
      set((s) => ({
        currentZone: zone,
        currentChapter: zone === 'magical_market' ? Math.max(s.currentChapter, 2) : s.currentChapter,
        unlockedZones: s.unlockedZones.includes(zone) ? s.unlockedZones : [...s.unlockedZones, zone],
        spawnPosition: spawnPos,
        isTransitioningZone: false,
        cinematic:
          zone === 'magical_market' && !s.storyFlags.visited_market
            ? {
                active: true,
                id: 'ch2_opening',
                title: 'Chapter II: Lanternwick Market',
                subtitle: 'Cobblestones hum beneath floating brass lamps. Seek Vespera\'s Fine Wands ahead.',
                cameraPos: [0, 7, 20],
                cameraLookAt: [0, 2.5, 0],
                duration: 4.5,
              }
            : null,
      }));
      if (zone === 'magical_market') {
        get().setStoryFlag('visited_market', true);
      }
      eventBus.emit('zone:change', { from: prev, to: zone });
      get().saveGame(false, spawnPos);
    }, 550);
  },

  setInteractionPrompt: (prompt) => {
    const cur = get().interactionPrompt;
    if (cur?.id === prompt?.id && cur?.label === prompt?.label) return;
    set({ interactionPrompt: prompt });
  },

  startDialogue: (dialogue) => {
    eventBus.emit('dialogue:start', { npcId: dialogue.npcId });
    set({ activeDialogue: dialogue, activePanel: 'none' });
  },

  advanceDialogue: (choiceId) => {
    const s = get();
    const dlg = s.activeDialogue;
    if (!dlg) return;
    const node = dlg.nodes[dlg.currentNodeId];
    if (!node) {
      set({ activeDialogue: null });
      return;
    }

    let nextId: string | null | undefined = node.nextNodeId;
    if (choiceId && node.choices) {
      const choice = node.choices.find((c) => c.id === choiceId);
      if (choice) {
        nextId = choice.nextNodeId;
        if (choice.effect) {
          const eff = choice.effect;
          if (eff.affinityNpc && eff.affinityDelta) {
            set((st) => ({
              npcAffinity: {
                ...st.npcAffinity,
                [eff.affinityNpc!]: (st.npcAffinity[eff.affinityNpc!] ?? 0) + eff.affinityDelta!,
              },
            }));
          }
          if (eff.storyFlag) {
            get().setStoryFlag(eff.storyFlag, true);
          }
          if (eff.giveItemId) {
            get().addItem(eff.giveItemId, 1);
          }
        }
      }
    }

    if (!nextId) {
      eventBus.emit('dialogue:end', { npcId: dlg.npcId });
      set({ activeDialogue: null });
      return;
    }

    const nextNode = dlg.nodes[nextId];
    if (!nextNode) {
      eventBus.emit('dialogue:end', { npcId: dlg.npcId });
      set({ activeDialogue: null });
      return;
    }

    set({ activeDialogue: { ...dlg, currentNodeId: nextId } });
    if (nextNode.onEnterAction === 'grant_invitation') {
      if (!get().storyFlags.received_invitation) {
        get().setStoryFlag('received_invitation', true);
        get().addItem('astrawick_invitation', 1);
        get().completeQuestObjective('q_ch1_envoy', 'obj_speak_aurelia');
        get().pushToast('Waygate Awakened', 'The Moonstone Waygate is now open at the north garden path!', 'quest');
        get().saveGame(false);
      }
    } else if (nextNode.onEnterAction === 'open_wand_shop') {
      set({ activeDialogue: null, activePanel: 'wand_shop' });
    }
  },

  closeDialogue: () => {
    const dlg = get().activeDialogue;
    if (dlg) eventBus.emit('dialogue:end', { npcId: dlg.npcId });
    set({ activeDialogue: null });
  },

  startCinematic: (cin) => {
    eventBus.emit('cinematic:start', { sceneId: cin.id });
    set({ cinematic: { ...cin, active: true } });
  },

  endCinematic: () => {
    const cin = get().cinematic;
    if (cin) eventBus.emit('cinematic:end', { sceneId: cin.id });
    set({ cinematic: null });
  },

  recordMysteriousEvent: (eventId, objectiveId) => {
    const s = get();
    if (!s.discoveredEvents.includes(eventId)) {
      set({ discoveredEvents: [...s.discoveredEvents, eventId] });
      s.completeQuestObjective('q_ch1_awakening', objectiveId);
      s.saveGame(false);
    }
  },

  equipWand: (wandId) => {
    const wand = WAND_CATALOG.find((w) => w.id === wandId);
    if (!wand) return;
    set((s) => {
      const exists = s.inventory.some((i) => i.id === wandId);
      const nextInventory: InventoryItem[] = exists
        ? s.inventory
        : [
            ...s.inventory,
            {
              id: wand.id,
              name: wand.name,
              category: 'wands',
              description: `${wand.wood}, ${wand.length}, ${wand.core}. ${wand.description}`,
              rarity: 'legendary',
              quantity: 1,
              icon: 'wand',
              equippable: true,
              stats: { Wood: wand.wood, Core: wand.core, Length: wand.length },
            },
          ];
      return {
        equippedWandId: wandId,
        inventory: nextInventory,
        activePanel: 'none',
      };
    });
    eventBus.emit('wand:equipped', { wandId });
    get().completeQuestObjective('q_ch2_supplies', 'obj_choose_wand');
    get().pushToast('Wand Bound!', `${wand.name} responds to your grasp.`, 'spell');
    get().saveGame(false);
  },

  unlockSpell: (spellId) => {
    set((s) => ({
      unlockedSpells: s.unlockedSpells.includes(spellId) ? s.unlockedSpells : [...s.unlockedSpells, spellId],
      selectedSpell: s.unlockedSpells.length === 0 ? spellId : s.selectedSpell,
    }));
    const def = SPELL_CATALOG[spellId];
    get().pushToast(`Spell Learned: ${def.name}`, def.description, 'spell');
  },

  selectSpell: (spellId) => {
    if (!get().unlockedSpells.includes(spellId)) return;
    set({ selectedSpell: spellId });
  },

  consumeManaAndStartCooldown: (spellId) => {
    const s = get();
    if (!s.equippedWandId || !s.unlockedSpells.includes(spellId)) return false;
    const def = SPELL_CATALOG[spellId];
    const now = performance.now() / 1000;
    if ((s.spellCooldowns[spellId] ?? 0) > now) return false;
    if (s.playerMana < def.manaCost) {
      s.pushToast('Low Arcane Energy', 'Wait a moment for your focus to replenish.', 'info');
      return false;
    }
    set({
      playerMana: Math.max(0, s.playerMana - def.manaCost),
      spellCooldowns: { ...s.spellCooldowns, [spellId]: now + def.cooldown },
    });
    return true;
  },

  regenMana: (delta) => {
    const s = get();
    if (s.playerMana >= 100) return;
    set({ playerMana: Math.min(100, s.playerMana + delta * 10) });
  },

  addItem: (itemId, quantity = 1) => {
    const template = ITEM_CATALOG[itemId];
    if (!template) return;
    set((s) => {
      const existing = s.inventory.find((i) => i.id === itemId);
      if (existing) {
        return {
          inventory: s.inventory.map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + quantity } : i)),
        };
      }
      return {
        inventory: [...s.inventory, { ...template, quantity }],
      };
    });
    eventBus.emit('item:collected', { itemId, quantity });
    get().pushToast(`Acquired ${template.name}`, quantity > 1 ? `x${quantity}` : undefined, 'item');
  },

  useItem: (itemId) => {
    const s = get();
    const item = s.inventory.find((i) => i.id === itemId);
    if (!item) return;
    if (item.category === 'wands') {
      s.equipWand(item.id);
      return;
    }
    if (itemId === 'brass_astrolabe_charm') {
      s.pushToast('Astrolabe Glows', 'Its needles point straight toward the Sealed Archive Gate.', 'info');
    }
  },

  collectWorldObject: (worldObjId, itemId, quantity = 1) => {
    const s = get();
    if (s.collectedIds.includes(worldObjId)) return;
    set({ collectedIds: [...s.collectedIds, worldObjId] });
    s.addItem(itemId, quantity);

    if (itemId === 'starlight_shard') {
      set((st) => {
        const quests = st.quests.map((q) => {
          if (q.id !== 'q_side_shards') return q;
          const objectives = q.objectives.map((o) => {
            const nextCount = Math.min(o.targetCount ?? 5, (o.currentCount ?? 0) + quantity);
            return { ...o, currentCount: nextCount, completed: nextCount >= (o.targetCount ?? 5) };
          });
          const allDone = objectives.every((o) => o.completed);
          return { ...q, objectives, status: allDone ? ('completed' as const) : q.status };
        });
        return { quests };
      });
    }

    if (itemId === 'primer_luminous_arts') {
      s.unlockSpell('lumis');
      s.unlockSpell('kinetis');
      s.completeQuestObjective('q_ch2_supplies', 'obj_collect_spellbook');
    }
    s.saveGame(false);
  },

  activateCrystal: (crystalId) => {
    const s = get();
    if (s.activatedCrystals.includes(crystalId)) return;
    const next = [...s.activatedCrystals, crystalId];
    set({ activatedCrystals: next });

    set((st) => {
      const quests = st.quests.map((q) => {
        if (q.id !== 'q_ch2_trial') return q;
        const objectives = q.objectives.map((o) => {
          if (o.id !== 'obj_activate_crystals') return o;
          const count = next.length;
          return { ...o, currentCount: count, completed: count >= (o.targetCount ?? 3) };
        });
        return { ...q, objectives };
      });
      return { quests };
    });

    if (next.length >= 3) {
      s.setStoryFlag('archive_gate_open', true);
      s.pushToast('Archive Gate Unsealed!', 'All three Resonance Crystals sing in harmony. Enter the Gate!', 'quest');
    } else {
      s.pushToast('Crystal Resonates!', `${next.length} of 3 Arcane Crystals aligned.`, 'spell');
    }
    s.saveGame(false);
  },

  setStoryFlag: (flag, value = true) =>
    set((s) => ({
      storyFlags: { ...s.storyFlags, [flag]: value },
    })),

  completeQuestObjective: (questId, objectiveId) => {
    let justCompletedQuestTitle: string | null = null;
    set((s) => {
      const quests = s.quests.map((q) => {
        if (q.id !== questId) return q;
        const objectives = q.objectives.map((o) => (o.id === objectiveId ? { ...o, completed: true } : o));
        const allDone = objectives.every((o) => o.completed);
        if (allDone && q.status !== 'completed') {
          justCompletedQuestTitle = q.title;
        }
        return {
          ...q,
          objectives,
          status: allDone ? ('completed' as const) : q.status === 'locked' ? ('active' as const) : q.status,
        };
      });

      // Chain unlock next story quests cleanly
      const updated = quests.map((q) => {
        if (questId === 'q_ch1_awakening' && justCompletedQuestTitle && q.id === 'q_ch1_envoy' && q.status === 'locked') {
          return { ...q, status: 'active' as const };
        }
        if (questId === 'q_ch1_envoy' && justCompletedQuestTitle && q.id === 'q_ch2_supplies' && q.status === 'locked') {
          return { ...q, status: 'active' as const };
        }
        if (questId === 'q_ch2_supplies' && justCompletedQuestTitle && q.id === 'q_ch2_trial' && q.status === 'locked') {
          return { ...q, status: 'active' as const };
        }
        return q;
      });

      return { quests: updated };
    });

    if (justCompletedQuestTitle) {
      eventBus.emit('quest:completed', { questId });
      get().pushToast('Quest Completed', justCompletedQuestTitle, 'quest');

      if (questId === 'q_ch1_awakening') {
        get().startCinematic({
          id: 'aurelia_arrival',
          title: 'The Midnight Envoy Arrives',
          subtitle: 'Golden wings glimmer beyond the garden wall. Someone—or something—seeks you out.',
          cameraPos: [0, 4.5, -6],
          cameraLookAt: [0, 1.8, -14],
          duration: 4.0,
        });
      }
    } else {
      eventBus.emit('quest:updated', { questId, stepId: objectiveId });
    }
  },

  completeDemo: () => {
    const s = get();
    s.completeQuestObjective('q_ch2_trial', 'obj_pass_gate');
    s.setStoryFlag('demo_completed', true);
    s.saveGame(false);
    set({ screen: 'demo_complete', activePanel: 'none' });
  },

  pushToast: (title, subtitle, kind = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, title, subtitle, kind }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setPlayerTelemetry: (telemetry) => set({ playerTelemetry: telemetry }),
}));
