import { useEffect } from 'react';
import { PhaserGame } from '@/game/PhaserGame';
import { musicSystem } from '@/game/systems/MusicSystem';
import { useGameStore } from '@/store/gameStore';
import { preloadAssetPacks } from '@/systems/assets';
import { CharacterCreator } from '@/ui/CharacterCreator';
import { DialogueOverlay } from '@/ui/DialogueOverlay';
import { ForgeModal } from '@/ui/ForgeModal';
import { HudOverlay } from '@/ui/HudOverlay';
import { InventoryModal } from '@/ui/InventoryModal';
import { JournalModal } from '@/ui/JournalModal';
import { SceneDirectorOverlay } from '@/ui/SceneDirectorOverlay';
import { TailorModal } from '@/ui/TailorModal';
import { WorldMapModal } from '@/ui/WorldMapModal';

export function App() {
  const screen = useGameStore((s) => s.screen);
  const activeModal = useGameStore((s) => s.activeModal);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const openModal = useGameStore((s) => s.openModal);

  // Preload pack-scoped PNG sprite sheets & JSON manifests once on app mount
  useEffect(() => {
    void preloadAssetPacks();
  }, []);

  // Keep menus silent and gently low-pass muffle music whenever modals or dialogue are open
  useEffect(() => {
    if (screen !== 'playing') {
      musicSystem.setRoomMuffled(false);
      musicSystem.setTrack('silent');
    }
  }, [screen]);

  useEffect(() => {
    musicSystem.setMuffled(Boolean(activeModal || activeDialogue));
  }, [activeModal, activeDialogue]);

  // Global [M] mute hotkey (strictly guarded when focus is in any text/form input)
  useEffect(() => {
    const onMuteKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key !== 'm' && e.key !== 'M') return;
      const el = document.activeElement as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      useGameStore.getState().toggleAudioMute(true);
    };
    window.addEventListener('keydown', onMuteKey);
    return () => window.removeEventListener('keydown', onMuteKey);
  }, []);

  // Ensure Escape reliably closes any open modal even when a React button inside has focus
  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) {
        return;
      }
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        e.preventDefault();
        openModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, openModal]);

  return (
    <div className="app-root">
      <PhaserGame />
      {screen === 'creator' ? (
        <CharacterCreator />
      ) : (
        <>
          <HudOverlay />
          <SceneDirectorOverlay />
          <DialogueOverlay />
          <JournalModal />
          <WorldMapModal />
          <InventoryModal />
          <TailorModal />
          <ForgeModal />
        </>
      )}
    </div>
  );
}
