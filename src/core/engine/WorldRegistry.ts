import * as THREE from 'three';
import { SpellId } from '../game-state/types';

export interface InteractableEntry {
  id: string;
  label: string;
  position: THREE.Vector3;
  radius: number;
  enabled: boolean;
  onInteract: () => void;
}

export interface SpellTargetEntry {
  id: string;
  position: THREE.Vector3;
  radius: number;
  acceptedSpells: SpellId[];
  onHit: (spellId: SpellId) => void;
}

export interface SpellProjectileRequest {
  id: string;
  spellId: SpellId;
  origin: [number, number, number];
  direction: [number, number, number];
  color: string;
  secondaryColor: string;
}

class WorldRegistry {
  public playerPos = new THREE.Vector3(0, 1.2, 6);
  public playerYaw = 0;
  public cameraYaw = 0;
  public cameraPitch = 0.25;
  public playerAnimState: string = 'idle';
  public castAnimTimer = 0;
  public collectAnimTimer = 0;
  public celebrateAnimTimer = 0;

  private interactables = new Map<string, InteractableEntry>();
  private spellTargets = new Map<string, SpellTargetEntry>();
  private projectileListeners = new Set<(req: SpellProjectileRequest) => void>();

  public registerInteractable(entry: InteractableEntry): () => void {
    this.interactables.set(entry.id, entry);
    return () => {
      this.interactables.delete(entry.id);
    };
  }

  public registerSpellTarget(entry: SpellTargetEntry): () => void {
    this.spellTargets.set(entry.id, entry);
    return () => {
      this.spellTargets.delete(entry.id);
    };
  }

  public findClosestInteractable(pos: THREE.Vector3): InteractableEntry | null {
    let best: InteractableEntry | null = null;
    let bestDist = Infinity;
    for (const item of this.interactables.values()) {
      if (!item.enabled) continue;
      const dist = pos.distanceTo(item.position);
      if (dist <= item.radius && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  public getSpellTargets(): SpellTargetEntry[] {
    return Array.from(this.spellTargets.values());
  }

  public clearAll(): void {
    this.interactables.clear();
    this.spellTargets.clear();
  }

  public onProjectileSpawn(cb: (req: SpellProjectileRequest) => void): () => void {
    this.projectileListeners.add(cb);
    return () => this.projectileListeners.delete(cb);
  }

  public spawnProjectile(req: SpellProjectileRequest): void {
    this.projectileListeners.forEach((cb) => cb(req));
  }
}

export const worldRegistry = new WorldRegistry();
