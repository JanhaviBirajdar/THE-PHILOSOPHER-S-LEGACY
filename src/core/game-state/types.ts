export type GameScreen =
  | 'main_menu'
  | 'character_creation'
  | 'playing'
  | 'demo_complete'
  | 'game_complete';

export type ZoneId =
  | 'mysterious_home'
  | 'magical_market'
  | 'enchanted_train'
  | 'astralwick_castle'
  | 'forbidden_forest'
  | 'underground_chambers';

export type QualityPreset = 'low' | 'medium' | 'high';

export type HairStyleId = 'swept' | 'tousled' | 'braids' | 'curly' | 'noble';
export type OutfitStyleId = 'scholar' | 'traveler' | 'alchemist';
export type AccessoryId = 'none' | 'spectacles' | 'scarf' | 'satchel';

export interface PlayerCustomization {
  name: string;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  outfitStyle: OutfitStyleId;
  cloakColor: string;
  accessory: AccessoryId;
}

export type ItemCategory =
  | 'wands'
  | 'spellbooks'
  | 'ingredients'
  | 'potions'
  | 'magical_objects'
  | 'collectibles'
  | 'quest_items';

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  quantity: number;
  icon: string;
  equippable?: boolean;
  usable?: boolean;
  stats?: Record<string, string>;
}

export type SpellId = 'lumis' | 'kinetis' | 'reparo' | 'aegis' | 'ventus' | 'accio';

export interface SpellDefinition {
  id: SpellId;
  name: string;
  incantation: string;
  description: string;
  color: string;
  secondaryColor: string;
  cooldown: number;
  manaCost: number;
  keyHint: string;
  unlocked: boolean;
}

export interface WandDefinition {
  id: string;
  name: string;
  wood: string;
  core: string;
  length: string;
  flexibility: string;
  color: string;
  trailColor: string;
  description: string;
}

export interface PotionRecipe {
  id: string;
  name: string;
  difficulty: 'Apprentice' | 'Adept' | 'Master';
  description: string;
  ingredients: string[]; // ordered ingredient item IDs
  targetHeat: 'low' | 'medium' | 'high';
  stirCount: number;
  color: string;
  rewardItemId: string;
}

export interface CreatureEntry {
  id: string;
  name: string;
  species: string;
  habitat: string;
  description: string;
  discovered: boolean;
  befriended: boolean;
}

export interface QuestObjective {
  id: string;
  description: string;
  completed: boolean;
  currentCount?: number;
  targetCount?: number;
}

export interface QuestDefinition {
  id: string;
  chapter: number;
  title: string;
  description: string;
  hint?: string;
  isSideQuest?: boolean;
  status: 'locked' | 'active' | 'completed';
  objectives: QuestObjective[];
}

export interface DialogueChoice {
  id: string;
  label: string;
  nextNodeId: string | null;
  effect?: {
    affinityNpc?: string;
    affinityDelta?: number;
    storyFlag?: string;
    giveItemId?: string;
    unlockSpell?: SpellId;
    completeObjective?: { questId: string; objectiveId: string };
  };
}

export interface DialogueNode {
  id: string;
  speaker: string;
  speakerTitle?: string;
  text: string;
  choices?: DialogueChoice[];
  nextNodeId?: string | null;
  onEnterAction?: string;
}

export interface ActiveDialogue {
  npcId: string;
  nodes: Record<string, DialogueNode>;
  currentNodeId: string;
}

export interface CinematicState {
  active: boolean;
  id: string;
  title: string;
  subtitle: string;
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
  duration?: number;
}

export interface GameSettings {
  quality: QualityPreset;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  cameraDistance: number;
  cameraSensitivity: number;
  showMobileControls: 'auto' | 'always' | 'off';
  invertY: boolean;
}

export interface PlayerRuntimeTelemetry {
  x: number;
  y: number;
  z: number;
  yaw: number;
  state: string;
}

export type EndingId = 'ending_guardian' | 'ending_seeker' | 'ending_destroyer';

export interface GameSaveData {
  version: number;
  timestamp: number;
  currentChapter: number;
  currentZone: ZoneId;
  unlockedZones: ZoneId[];
  customization: PlayerCustomization;
  equippedWandId: string | null;
  unlockedSpells: SpellId[];
  selectedSpell: SpellId;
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
  playerPosition: [number, number, number];
}
