import { Button } from "@/components/ui/button";
import { useGame } from "@/game/store";

export function WinDeath({ win, onMenu }: { win: boolean; onMenu: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-bg/75 p-4">
      <div className="w-full max-w-sm rounded-[var(--radius-xl)] border border-border bg-surface p-6 text-center">
        <h2 className="font-display text-3xl text-fg">{win ? "Faza zamknięta" : "Upadek"}</h2>
        <p className="mt-2 text-sm text-fg-muted">
          {win
            ? "Oko Fazy prysło. Świat jest twój — kop dalej albo zacznij nowy."
            : "Odradzasz się przy obozie. Ekwipunek zostaje przy tobie."}
        </p>
        <div className="mt-5 flex flex-col gap-2">
          {win ? (
            <Button onClick={() => useGame.getState().setPhase("playing")}>Zostań w świecie</Button>
          ) : (
            <Button onClick={() => useGame.getState().setPhase("playing")}>Dalej</Button>
          )}
          <Button variant="secondary" onClick={onMenu}>
            Menu
          </Button>
        </div>
      </div>
    </div>
  );
}
