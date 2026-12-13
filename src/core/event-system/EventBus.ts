export type GameEventMap = {
  'spell:cast': { spellId: string; origin: [number, number, number]; direction: [number, number, number] };
  'spell:hit': { spellId: string; targetId: string; position: [number, number, number] };
  'quest:updated': { questId: string; stepId?: string };
  'quest:completed': { questId: string };
  'item:collected': { itemId: string; quantity: number };
  'wand:equipped': { wandId: string };
  'dialogue:start': { npcId: string };
  'dialogue:end': { npcId: string };
  'cinematic:start': { sceneId: string };
  'cinematic:end': { sceneId: string };
  'zone:change': { from: string; to: string };
  'save:triggered': { manual: boolean; timestamp: number };
  'toast:show': { title: string; subtitle?: string; kind?: 'info' | 'quest' | 'spell' | 'item' };
};

type EventCallback<T> = (payload: T) => void;

class EventBus {
  private listeners = new Map<keyof GameEventMap, Set<EventCallback<never>>>();

  on<K extends keyof GameEventMap>(event: K, callback: EventCallback<GameEventMap[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    set.add(callback as EventCallback<never>);
    return () => {
      set.delete(callback as EventCallback<never>);
    };
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((cb) => {
      (cb as EventCallback<GameEventMap[K]>)(payload);
    });
  }
}

export const eventBus = new EventBus();
