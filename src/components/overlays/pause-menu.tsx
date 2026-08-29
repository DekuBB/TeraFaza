import { Button } from "@/components/ui/button";
import { useGame } from "@/game/store";

export function PauseMenu({ onMenu }: { onMenu: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-bg/70 p-4">
      <div className="w-full max-w-sm rounded-[var(--radius-xl)] border border-border bg-surface p-5">
        <h2 className="font-display text-2xl text-fg">Pauza</h2>
        <p className="mt-1 text-sm text-fg-muted">Postęp zapisuje się automatycznie.</p>
        <div className="mt-5 flex flex-col gap-2">
          <Button size="lg" onClick={() => useGame.getState().setPhase("playing")}>
            Wznów
          </Button>
          <Button variant="secondary" onClick={() => useGame.getState().setPhase("inventory")}>
            Ekwipunek
          </Button>
          <Button variant="secondary" onClick={() => useGame.getState().setPhase("telegram")}>
            Telegram
          </Button>
          <Button variant="ghost" onClick={onMenu}>
            Wyjście do menu
          </Button>
        </div>
      </div>
    </div>
  );
}
