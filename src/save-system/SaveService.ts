import { GameSaveData } from '../core/game-state/types';
import { SAVE_STORAGE_KEY } from '../core/game-state/useGameStore';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

export const SaveService = {
  saveLocal(data: GameSaveData): boolean {
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },

  loadLocal(): GameSaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as GameSaveData;
    } catch {
      return null;
    }
  },

  clearLocal(): void {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore
    }
  },

  async syncToCloud(profileId: string, data: GameSaveData): Promise<{ ok: boolean; reason?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, reason: 'Supabase credentials not configured; saved locally.' };
    }
    const { error } = await supabase.from('player_saves').upsert(
      {
        profile_id: profileId,
        save_data: data,
        current_chapter: data.currentChapter,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'profile_id' }
    );
    if (error) return { ok: false, reason: error.message };
    return { ok: true };
  },
};
