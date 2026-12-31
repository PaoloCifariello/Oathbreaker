import { PhaserGame } from '@/game/PhaserGame';
import { useGameStore } from '@/store/gameStore';
import { CharacterCreator } from '@/ui/CharacterCreator';
import { CombatOverlay } from '@/ui/CombatOverlay';
import { DialogueOverlay } from '@/ui/DialogueOverlay';
import { ForgeModal } from '@/ui/ForgeModal';
import { HudOverlay } from '@/ui/HudOverlay';
import { InventoryModal } from '@/ui/InventoryModal';
import { JournalModal } from '@/ui/JournalModal';
import { TailorModal } from '@/ui/TailorModal';

export function App() {
  const screen = useGameStore((s) => s.screen);

  return (
    <div className="app-root">
      <PhaserGame />
      {screen === 'creator' ? (
        <CharacterCreator />
      ) : (
        <>
          <HudOverlay />
          <CombatOverlay />
          <DialogueOverlay />
          <JournalModal />
          <InventoryModal />
          <TailorModal />
          <ForgeModal />
        </>
      )}
    </div>
  );
}
