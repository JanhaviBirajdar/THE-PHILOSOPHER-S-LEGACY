import React, { useEffect } from 'react';
import { GameWorldCanvas } from '../world/streaming/GameWorldCanvas';
import { MainMenu } from '../ui/menus/MainMenu';
import { CharacterCreation } from '../ui/menus/CharacterCreation';
import { GameHUD } from '../ui/hud/GameHUD';
import { CinematicOverlay } from '../ui/hud/CinematicOverlay';
import { DialogueOverlay } from '../ui/dialogue/DialogueOverlay';
import { InventoryPanel } from '../ui/inventory/InventoryPanel';
import { JournalPanel } from '../ui/journal/JournalPanel';
import { WorldMapPanel } from '../ui/menus/WorldMapPanel';
import { WandShopModal } from '../ui/menus/WandShopModal';
import { HowToPlayModal, PauseModal, SettingsModal } from '../ui/menus/PauseAndSettingsModal';
import { MultiplayerLobbyModal } from '../ui/menus/MultiplayerLobbyModal';
import { DemoCompleteModal } from '../ui/menus/DemoCompleteModal';
import { PotionLabModal } from '../ui/potions/PotionLabModal';
import { ChamberChessModal } from '../ui/menus/ChamberChessModal';
import { GameCompleteModal } from '../ui/menus/GameCompleteModal';
import { useGameStore } from '../core/game-state/useGameStore';
import { SPELL_ORDER, inputManager } from '../core/engine/InputManager';

export const App: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const activePanel = useGameStore((s) => s.activePanel);

  useEffect(() => {
    const detach = inputManager.attach();
    inputManager.setUICallbacks({
      onToggleInventory: () => {
        const s = useGameStore.getState();
        if (s.screen === 'playing' && !s.activeDialogue) s.togglePanel('inventory');
      },
      onToggleJournal: () => {
        const s = useGameStore.getState();
        if (s.screen === 'playing' && !s.activeDialogue) s.togglePanel('journal');
      },
      onToggleMap: () => {
        const s = useGameStore.getState();
        if (s.screen === 'playing' && !s.activeDialogue) s.togglePanel('map');
      },
      onTogglePause: () => {
        const s = useGameStore.getState();
        if (s.screen !== 'playing') {
          if (s.activePanel !== 'none') s.setActivePanel('none');
          return;
        }
        if (s.activeDialogue) {
          s.closeDialogue();
          return;
        }
        if (s.activePanel !== 'none') {
          s.setActivePanel('none');
        } else {
          s.setActivePanel('pause');
        }
      },
      onToggleSpellWheel: () => {
        const s = useGameStore.getState();
        if (s.screen === 'playing' && !s.activeDialogue && s.unlockedSpells.length > 0) {
          s.togglePanel('spell_wheel');
        }
      },
      onSpellKey: (idx) => {
        const s = useGameStore.getState();
        const spellId = SPELL_ORDER[idx];
        if (spellId && s.unlockedSpells.includes(spellId)) {
          s.selectSpell(spellId);
        }
      },
    });
    return detach;
  }, []);

  // Auto-save checkpoint every 45s during gameplay
  useEffect(() => {
    if (screen !== 'playing') return;
    const interval = window.setInterval(() => {
      useGameStore.getState().saveGame(false);
    }, 45000);
    return () => window.clearInterval(interval);
  }, [screen]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#080b14]">
      <GameWorldCanvas />

      {screen === 'main_menu' && <MainMenu />}
      {screen === 'character_creation' && <CharacterCreation />}
      {screen === 'playing' && (
        <>
          <GameHUD />
          <CinematicOverlay />
          <DialogueOverlay />
        </>
      )}
      {screen === 'demo_complete' && <DemoCompleteModal />}
      {screen === 'game_complete' && <GameCompleteModal />}

      {/* Modals */}
      {activePanel === 'inventory' && <InventoryPanel />}
      {activePanel === 'journal' && <JournalPanel />}
      {activePanel === 'map' && <WorldMapPanel />}
      {activePanel === 'wand_shop' && <WandShopModal />}
      {activePanel === 'potion_lab' && <PotionLabModal />}
      {activePanel === 'chamber_chess' && <ChamberChessModal />}
      {activePanel === 'pause' && <PauseModal />}
      {activePanel === 'settings' && <SettingsModal />}
      {activePanel === 'howto' && <HowToPlayModal />}
      {activePanel === 'multiplayer' && <MultiplayerLobbyModal />}
    </div>
  );
};

export default App;
