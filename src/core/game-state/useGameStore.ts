import { create } from 'zustand';
import {
  ActiveDialogue,
  CinematicState,
  CreatureEntry,
  EndingId,
  GameSaveData,
  GameScreen,
  GameSettings,
  InventoryItem,
  PlayerCustomization,
  PlayerRuntimeTelemetry,
  QuestDefinition,
  SpellId,
  ZoneId,
} from './types';
import { eventBus } from '../event-system/EventBus';
import {
  INITIAL_CREATURES,
  ITEM_CATALOG,
  POTION_RECIPES,
  SPELL_CATALOG,
  WAND_CATALOG,
  createInitialQuests,
} from '../../chapters/chapterData';

export { WAND_CATALOG, SPELL_CATALOG, ITEM_CATALOG, POTION_RECIPES };

export const SAVE_STORAGE_KEY = 'philosophers_legacy_save_v1';
export const SETTINGS_STORAGE_KEY = 'philosophers_legacy_settings_v1';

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

export type ActivePanel =
  | 'none'
  | 'inventory'
  | 'journal'
  | 'map'
  | 'pause'
  | 'settings'
  | 'howto'
  | 'wand_shop'
  | 'potion_lab'
  | 'creatures'
  | 'chamber_chess'
  | 'multiplayer'
  | 'spell_wheel';

interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'info' | 'quest' | 'spell' | 'item';
}

const ZONE_CHAPTER_MAP: Record<ZoneId, number> = {
  mysterious_home: 1,
  magical_market: 2,
  enchanted_train: 3,
  astralwick_castle: 4,
  forbidden_forest: 6,
  underground_chambers: 7,
};

const ZONE_CINEMATICS: Partial<Record<ZoneId, { id: string; title: string; subtitle: string; flag: string }>> = {
  magical_market: {
    id: 'ch2_opening',
    title: 'Chapter II: Lanternwick Market',
    subtitle: 'Cobblestones hum beneath floating brass lamps. Seek Vespera\'s Fine Wands ahead.',
    flag: 'visited_market',
  },
  enchanted_train: {
    id: 'ch3_opening',
    title: 'Chapter III: The Enchanted Express',
    subtitle: 'Steam curls across moonlit peaks as the scarlet locomotive races toward Astralwick.',
    flag: 'visited_train',
  },
  astralwick_castle: {
    id: 'ch4_opening',
    title: 'Chapter IV: Astralwick Castle',
    subtitle: 'Candlelit spires rise above the mist. Welcome to your magical academy.',
    flag: 'visited_castle',
  },
  forbidden_forest: {
    id: 'ch6_opening',
    title: 'Chapter VI: The Whispering Woods',
    subtitle: 'Ancient pines guard forgotten runes and wild creatures beneath silver fog.',
    flag: 'visited_forest',
  },
  underground_chambers: {
    id: 'ch7_opening',
    title: 'Chapter VII: The Sunken Chambers',
    subtitle: 'Seven arcane trials shield the Philosopher\'s Legacy deep beneath the castle.',
    flag: 'visited_chambers',
  },
};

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
  aegisActiveUntil: number;
  isFlying: boolean;
  inventory: InventoryItem[];
  quests: QuestDefinition[];
  creatures: CreatureEntry[];
  brewedPotions: string[];
  storyFlags: Record<string, boolean>;
  npcAffinity: Record<string, number>;
  discoveredEvents: string[];
  activatedCrystals: string[];
  collectedIds: string[];
  endingUnlocked: EndingId | null;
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
  damagePlayer: (amount: number) => void;
  healPlayer: (amount: number) => void;
  setFlying: (flying: boolean) => void;

  addItem: (itemId: string, quantity?: number) => void;
  removeItem: (itemId: string, quantity?: number) => void;
  useItem: (itemId: string) => void;
  collectWorldObject: (worldObjId: string, itemId: string, quantity?: number) => void;
  brewPotion: (recipeId: string) => boolean;
  discoverCreature: (creatureId: string) => void;
  befriendCreature: (creatureId: string) => void;

  activateCrystal: (crystalId: string) => void;
  setStoryFlag: (flag: string, value?: boolean) => void;
  setChapter: (chapter: number) => void;
  completeQuestObjective: (questId: string, objectiveId: string) => void;
  incrementQuestObjective: (questId: string, objectiveId: string, amount?: number) => void;
  completeDemo: () => void;
  finishGame: (ending: EndingId) => void;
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
  aegisActiveUntil: 0,
  isFlying: false,
  inventory: [],
  quests: createInitialQuests(),
  creatures: INITIAL_CREATURES.map((c) => ({ ...c })),
  brewedPotions: [],
  storyFlags: {},
  npcAffinity: { aurelia: 0, vespera: 0, caelum: 0, mira: 0, corvus: 0 },
  discoveredEvents: [],
  activatedCrystals: [],
  collectedIds: [],
  endingUnlocked: null,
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

  setScreen: (screen) => set({ screen, activePanel: 'none', isFlying: false }),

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
      aegisActiveUntil: 0,
      isFlying: false,
      inventory: [],
      quests: freshQuests,
      creatures: INITIAL_CREATURES.map((c) => ({ ...c })),
      brewedPotions: [],
      storyFlags: {},
      npcAffinity: { aurelia: 0, vespera: 0, caelum: 0, mira: 0, corvus: 0 },
      discoveredEvents: [],
      activatedCrystals: [],
      collectedIds: [],
      endingUnlocked: null,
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
    // Merge saved quests with any newly added chapters cleanly
    const baseQuests = createInitialQuests();
    const mergedQuests = baseQuests.map((bq) => saved.quests.find((sq) => sq.id === bq.id) ?? bq);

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
      quests: mergedQuests,
      creatures: saved.creatures ?? INITIAL_CREATURES.map((c) => ({ ...c })),
      brewedPotions: saved.brewedPotions ?? [],
      storyFlags: saved.storyFlags,
      npcAffinity: saved.npcAffinity,
      discoveredEvents: saved.discoveredEvents,
      activatedCrystals: saved.activatedCrystals,
      collectedIds: saved.collectedIds,
      endingUnlocked: saved.endingUnlocked ?? null,
      playerHealth: saved.playerHealth,
      playerMana: saved.playerMana,
      spawnPosition: saved.playerPosition,
      isFlying: false,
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
      version: 2,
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
      creatures: s.creatures,
      brewedPotions: s.brewedPotions,
      storyFlags: s.storyFlags,
      npcAffinity: s.npcAffinity,
      discoveredEvents: s.discoveredEvents,
      activatedCrystals: s.activatedCrystals,
      collectedIds: s.collectedIds,
      endingUnlocked: s.endingUnlocked,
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
      // ignore
    }
  },

  transitionToZone: (zone, spawnPos) => {
    const prev = get().currentZone;
    set({ isTransitioningZone: true, activePanel: 'none', interactionPrompt: null, isFlying: false });
    setTimeout(() => {
      const targetChapter = ZONE_CHAPTER_MAP[zone];
      const cinMeta = ZONE_CINEMATICS[zone];
      const sNow = get();
      const shouldPlayCin = cinMeta && !sNow.storyFlags[cinMeta.flag];

      set((s) => ({
        currentZone: zone,
        currentChapter: Math.max(s.currentChapter, targetChapter),
        unlockedZones: s.unlockedZones.includes(zone) ? s.unlockedZones : [...s.unlockedZones, zone],
        spawnPosition: spawnPos,
        isTransitioningZone: false,
        cinematic: shouldPlayCin
          ? {
              active: true,
              id: cinMeta!.id,
              title: cinMeta!.title,
              subtitle: cinMeta!.subtitle,
              cameraPos: [spawnPos[0] + 6, spawnPos[1] + 5, spawnPos[2] + 9],
              cameraLookAt: [spawnPos[0], spawnPos[1] + 1, spawnPos[2] - 8],
              duration: 4.2,
            }
          : null,
      }));
      if (cinMeta) {
        get().setStoryFlag(cinMeta.flag, true);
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
          if (eff.unlockSpell) {
            get().unlockSpell(eff.unlockSpell);
          }
          if (eff.completeObjective) {
            get().completeQuestObjective(eff.completeObjective.questId, eff.completeObjective.objectiveId);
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
    } else if (nextNode.onEnterAction === 'open_potion_lab') {
      set({ activeDialogue: null, activePanel: 'potion_lab' });
    } else if (nextNode.onEnterAction === 'open_chess_chamber') {
      set({ activeDialogue: null, activePanel: 'chamber_chess' });
    } else if (nextNode.onEnterAction === 'ending_guardian') {
      get().finishGame('ending_guardian');
    } else if (nextNode.onEnterAction === 'ending_seeker') {
      get().finishGame('ending_seeker');
    } else if (nextNode.onEnterAction === 'ending_destroyer') {
      get().finishGame('ending_destroyer');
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
    const already = get().unlockedSpells.includes(spellId);
    set((s) => ({
      unlockedSpells: already ? s.unlockedSpells : [...s.unlockedSpells, spellId],
      selectedSpell: s.unlockedSpells.length === 0 ? spellId : s.selectedSpell,
    }));
    if (!already) {
      const def = SPELL_CATALOG[spellId];
      get().pushToast(`Spell Learned: ${def.name}`, def.description, 'spell');
    }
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
      s.pushToast('Low Arcane Energy', 'Wait a moment or drink a Lumina Draught.', 'info');
      return false;
    }
    const patch: Partial<GameStoreState> = {
      playerMana: Math.max(0, s.playerMana - def.manaCost),
      spellCooldowns: { ...s.spellCooldowns, [spellId]: now + def.cooldown },
    };
    if (spellId === 'aegis') {
      patch.aegisActiveUntil = now + 6.5;
    }
    set(patch);
    return true;
  },

  regenMana: (delta) => {
    const s = get();
    if (s.playerMana >= 100) return;
    set({ playerMana: Math.min(100, s.playerMana + delta * 12) });
  },

  damagePlayer: (amount) => {
    const s = get();
    const now = performance.now() / 1000;
    if (s.aegisActiveUntil > now) {
      s.pushToast('Aegis Shielded!', 'Your protective ward deflected the hazard.', 'spell');
      return;
    }
    const nextHp = Math.max(15, s.playerHealth - amount);
    set({ playerHealth: nextHp });
    s.pushToast('Hazard Damage!', 'Cast Aegis (4 + F) to shield yourself against thorns.', 'info');
  },

  healPlayer: (amount) => {
    set((s) => ({ playerHealth: Math.min(100, s.playerHealth + amount) }));
  },

  setFlying: (flying) => set({ isFlying: flying }),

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

  removeItem: (itemId, quantity = 1) => {
    set((s) => ({
      inventory: s.inventory
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - quantity } : i))
        .filter((i) => i.quantity > 0),
    }));
  },

  useItem: (itemId) => {
    const s = get();
    const item = s.inventory.find((i) => i.id === itemId);
    if (!item) return;
    if (item.category === 'wands') {
      s.equipWand(item.id);
      return;
    }
    if (itemId === 'potion_lumina') {
      set({ playerMana: 100 });
      s.removeItem('potion_lumina', 1);
      s.pushToast('Lumina Draught', 'Arcane Energy fully restored!', 'spell');
    } else if (itemId === 'potion_verdant') {
      s.healPlayer(50);
      s.removeItem('potion_verdant', 1);
      s.pushToast('Verdant Elixir', 'Vitality restored (+50 Health).', 'spell');
    } else if (itemId === 'brass_astrolabe_charm') {
      s.pushToast('Astrolabe Glows', 'Its brass needles point steadily toward the next arcane seal.', 'info');
    }
  },

  collectWorldObject: (worldObjId, itemId, quantity = 1) => {
    const s = get();
    if (s.collectedIds.includes(worldObjId)) return;
    set({ collectedIds: [...s.collectedIds, worldObjId] });
    s.addItem(itemId, quantity);

    if (itemId === 'starlight_shard') {
      s.incrementQuestObjective('q_side_shards', 'obj_collect_shards', quantity);
    }

    if (itemId === 'primer_luminous_arts') {
      s.unlockSpell('lumis');
      s.unlockSpell('kinetis');
      s.completeQuestObjective('q_ch2_supplies', 'obj_collect_spellbook');
    }

    if (itemId === 'manual_restoration') {
      s.unlockSpell('reparo');
      s.incrementQuestObjective('q_ch3_express', 'obj_find_train_items', 1);
    }

    if (itemId === 'conductors_key') {
      s.incrementQuestObjective('q_ch3_express', 'obj_find_train_items', 1);
    }

    s.saveGame(false);
  },

  brewPotion: (recipeId) => {
    const s = get();
    const recipe = POTION_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    // Check ingredients
    for (const ingId of recipe.ingredients) {
      const invItem = s.inventory.find((i) => i.id === ingId);
      if (!invItem || invItem.quantity < 1) {
        s.pushToast('Missing Ingredient', `You need ${ITEM_CATALOG[ingId]?.name ?? ingId}.`, 'info');
        return false;
      }
    }
    // Consume ingredients & grant brewed potion
    recipe.ingredients.forEach((ingId) => get().removeItem(ingId, 1));
    get().addItem(recipe.rewardItemId, 1);
    set((st) => ({
      brewedPotions: st.brewedPotions.includes(recipeId) ? st.brewedPotions : [...st.brewedPotions, recipeId],
    }));
    if (recipeId === 'recipe_lumina') {
      get().completeQuestObjective('q_ch5_lessons', 'obj_class_potions');
    }
    get().saveGame(false);
    return true;
  },

  discoverCreature: (creatureId) => {
    set((s) => ({
      creatures: s.creatures.map((c) => (c.id === creatureId ? { ...c, discovered: true } : c)),
    }));
  },

  befriendCreature: (creatureId) => {
    const target = get().creatures.find((c) => c.id === creatureId);
    if (!target || target.befriended) return;
    set((s) => ({
      creatures: s.creatures.map((c) =>
        c.id === creatureId ? { ...c, discovered: true, befriended: true } : c
      ),
    }));
    get().pushToast('Creature Befriended!', `${target.name} now trusts you.`, 'quest');
    const updated = get().creatures;
    const moth = updated.find((c) => c.id === 'lumina_moth')?.befriended;
    const sprite = updated.find((c) => c.id === 'pebble_sprite')?.befriended;
    if (moth && sprite) {
      get().completeQuestObjective('q_ch5_lessons', 'obj_class_creatures');
    }
    get().saveGame(false);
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
      s.pushToast('Archive Gate Unsealed!', 'All three Resonance Crystals sing in harmony. Step into the Gate!', 'quest');
    } else {
      s.pushToast('Crystal Resonates!', `${next.length} of 3 Arcane Crystals aligned.`, 'spell');
    }
    s.saveGame(false);
  },

  setStoryFlag: (flag, value = true) =>
    set((s) => ({
      storyFlags: { ...s.storyFlags, [flag]: value },
    })),

  setChapter: (chapter) =>
    set((s) => ({ currentChapter: Math.max(s.currentChapter, chapter) })),

  incrementQuestObjective: (questId, objectiveId, amount = 1) => {
    let completedNow = false;
    set((s) => {
      const quests = s.quests.map((q) => {
        if (q.id !== questId) return q;
        const objectives = q.objectives.map((o) => {
          if (o.id !== objectiveId) return o;
          const target = o.targetCount ?? 1;
          const nextCount = Math.min(target, (o.currentCount ?? 0) + amount);
          const done = nextCount >= target;
          if (done && !o.completed) completedNow = true;
          return { ...o, currentCount: nextCount, completed: done };
        });
        const allDone = objectives.every((o) => o.completed);
        return { ...q, objectives, status: allDone ? ('completed' as const) : q.status };
      });
      return { quests };
    });
    if (completedNow) {
      get().completeQuestObjective(questId, objectiveId);
    }
  },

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

      const chainMap: Record<string, string> = {
        q_ch1_awakening: 'q_ch1_envoy',
        q_ch1_envoy: 'q_ch2_supplies',
        q_ch2_supplies: 'q_ch2_trial',
        q_ch2_trial: 'q_ch3_express',
        q_ch3_express: 'q_ch4_castle',
        q_ch4_castle: 'q_ch5_lessons',
        q_ch5_lessons: 'q_ch6_forest',
        q_ch6_forest: 'q_ch7_chambers',
        q_ch7_chambers: 'q_ch8_stone',
      };

      const nextToUnlock = justCompletedQuestTitle ? chainMap[questId] : undefined;
      const updated = quests.map((q) => {
        if (nextToUnlock && q.id === nextToUnlock && q.status === 'locked') {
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
      if (questId === 'q_ch4_castle') {
        set((s) => ({ currentChapter: Math.max(s.currentChapter, 5) }));
      }
      if (questId === 'q_ch5_lessons') {
        get().unlockSpell('ventus');
        get().pushToast('Whispering Woods Unlocked', 'Head through the Forest Gate in the East Courtyard!', 'quest');
      }
      if (questId === 'q_ch7_chambers') {
        set((s) => ({ currentChapter: Math.max(s.currentChapter, 8) }));
      }
    } else {
      eventBus.emit('quest:updated', { questId, stepId: objectiveId });
    }
  },

  completeDemo: () => {
    const s = get();
    s.completeQuestObjective('q_ch2_trial', 'obj_pass_gate');
    s.setStoryFlag('demo_completed', true);
    s.transitionToZone('enchanted_train', [0, 1.5, 16]);
  },

  finishGame: (ending) => {
    const s = get();
    s.completeQuestObjective('q_ch8_stone', 'obj_final_choice');
    s.addItem('philosophers_stone', 1);
    set({ endingUnlocked: ending, screen: 'game_complete', activePanel: 'none', activeDialogue: null });
    s.saveGame(false);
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
