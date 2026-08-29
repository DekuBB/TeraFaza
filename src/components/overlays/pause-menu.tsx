import { Link } from "@tanstack/react-router";
import { UserCircle, LogIn, Sliders } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGame } from "@/game/store";
import { useCurrentUser } from "@/lib/auth/use-current-user";

export function PauseMenu({ onMenu }: { onMenu: () => void }) {
  const user = useCurrentUser();

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-bg/70 p-4">
      <div className="w-full max-w-sm rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-fg">Pauza</h2>
          {user ? (
            <div className="flex items-center gap-1.5 text-xs text-accent">
              <UserCircle className="size-4" />
              <span className="max-w-[120px] truncate">{user.displayName || user.primaryEmail}</span>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1 text-xs text-fg-muted hover:text-fg underline underline-offset-2"
            >
              <LogIn className="size-3.5" />
              <span>Zaloguj się</span>
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-muted">Postęp zapisuje się automatycznie.</p>
        <div className="mt-5 flex flex-col gap-2">
          <Button size="lg" onClick={() => useGame.getState().setPhase("playing")}>
            Wznów
          </Button>
          <Button variant="secondary" onClick={() => useGame.getState().setPhase("inventory")}>
            Ekwipunek
          </Button>
          <Button variant="secondary" onClick={() => useGame.getState().setPhase("settings")} className="gap-1.5">
            <Sliders className="size-4" /> Ustawienia gry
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

