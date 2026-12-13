import { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient';

export interface CoopPlayerSnapshot {
  playerId: string;
  name: string;
  position: [number, number, number];
  yaw: number;
  animState: string;
  equippedWandId: string | null;
}

export interface CoopRoomState {
  roomCode: string;
  connected: boolean;
  peers: Record<string, CoopPlayerSnapshot>;
  sharedQuestStep: string;
  mode: 'local_offline' | 'supabase_realtime';
}

class MultiplayerService {
  private channel: RealtimeChannel | null = null;
  private lastBroadcast = 0;

  public generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'AST-';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  public async joinRoom(
    roomCode: string,
    localPlayer: CoopPlayerSnapshot,
    onPeersUpdate: (peers: Record<string, CoopPlayerSnapshot>) => void,
    onPuzzleEvent: (payload: { puzzleId: string; state: string; actorId: string }) => void
  ): Promise<{ mode: 'local_offline' | 'supabase_realtime'; connected: boolean }> {
    if (!isSupabaseConfigured || !supabase) {
      return { mode: 'local_offline', connected: true };
    }

    await this.leaveRoom();
    const channel = supabase.channel(`legacy-room-${roomCode}`, {
      config: { presence: { key: localPlayer.playerId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<CoopPlayerSnapshot>();
        const peers: Record<string, CoopPlayerSnapshot> = {};
        Object.entries(state).forEach(([key, entries]) => {
          if (key !== localPlayer.playerId && entries.length > 0) {
            peers[key] = entries[0];
          }
        });
        onPeersUpdate(peers);
      })
      .on('broadcast', { event: 'player_snapshot' }, ({ payload }) => {
        const snap = payload as CoopPlayerSnapshot;
        if (snap.playerId !== localPlayer.playerId) {
          onPeersUpdate({ [snap.playerId]: snap });
        }
      })
      .on('broadcast', { event: 'puzzle_action' }, ({ payload }) => {
        onPuzzleEvent(payload as { puzzleId: string; state: string; actorId: string });
      });

    await channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track(localPlayer);
      }
    });

    this.channel = channel;
    return { mode: 'supabase_realtime', connected: true };
  }

  // Rate-limited snapshot broadcast (max ~10Hz) to avoid flooding database/realtime
  public broadcastSnapshot(snapshot: CoopPlayerSnapshot): void {
    const now = performance.now();
    if (now - this.lastBroadcast < 100 || !this.channel) return;
    this.lastBroadcast = now;
    this.channel.send({
      type: 'broadcast',
      event: 'player_snapshot',
      payload: snapshot,
    });
  }

  public async validateAndBroadcastPuzzleAction(
    roomCode: string,
    puzzleId: string,
    state: string,
    actorId: string
  ): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase.functions.invoke('validate-coop-action', {
          body: { roomCode, puzzleId, state, actorId },
        });
        if (data && data.valid === false) return false;
      } catch {
        // Fallback if edge function isn't deployed yet
      }
    }
    this.channel?.send({
      type: 'broadcast',
      event: 'puzzle_action',
      payload: { puzzleId, state, actorId },
    });
    return true;
  }

  public async leaveRoom(): Promise<void> {
    if (this.channel) {
      await this.channel.unsubscribe();
      this.channel = null;
    }
  }
}

export const multiplayerService = new MultiplayerService();
