# Architecture & Systems Guide

## Directory Layout

- `src/app/` — Root application shell & global hotkey bindings.
- `src/core/engine/` — Frame-rate-independent `InputManager` and `WorldRegistry` (zero React state updates during 60fps `useFrame` loops).
- `src/core/game-state/` — Zustand store (`useGameStore.ts`) managing chapter progression, quests, inventory, spells, customization, settings, and local persistence.
- `src/core/event-system/` — Typed `EventBus` for decoupled cross-system triggers (spell hits, quest completions, zone transitions).
- `src/player/controller/` — `ThirdPersonPlayer` combining Rapier `RigidBody` + `CapsuleCollider`, downward raycast ground detection, over-the-shoulder camera with Rapier wall collision raycasting, and cinematic camera overrides.
- `src/characters/` — Articulated procedural 3D `WizardCharacterModel` (smooth `MathUtils.damp` state machine for idle/walk/run/jump/fall/crouch/cast/collect/celebrate) and `NpcCharacter`.
- `src/world/` — Modular zone streaming (`GameWorldCanvas.tsx`), `MysteriousHomeEnv.tsx`, `MagicalMarketEnv.tsx`, `MainMenuBackdrop.tsx`, and `InteractiveProp.tsx`.
- `src/gameplay/spells/` — `SpellProjectiles.tsx` handling animated 3D spell orbs, impact bursts, and spell target validation.
- `src/audio/` — `AudioEngine.ts` Web Audio procedural synthesizer (ambient chords, footsteps, jump, spell casts, chimes, door unlock rumble).
- `src/save-system/` & `src/multiplayer/` — LocalStorage persistence (`philosophers_legacy_save_v1`) + Supabase PostgreSQL & Realtime room sync (`MultiplayerService.ts`) + Local 2-Player Enchanted Chess.
- `supabase/` — Initial SQL schema migration (`001_initial_schema.sql`) and Edge Function (`validate-coop-action`) for authoritative puzzle state validation.
