import { PhaserGame } from '@/game/PhaserGame';
import { useGameStore } from '@/store/gameStore';
import { CharacterCreator } from '@/ui/CharacterCreator';
import { DialogueOverlay } from '@/ui/DialogueOverlay';
import { HudOverlay } from '@/ui/HudOverlay';
import { JournalModal } from '@/ui/JournalModal';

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
          <DialogueOverlay />
          <JournalModal />
        </>
      )}
    </div>
  );
}
