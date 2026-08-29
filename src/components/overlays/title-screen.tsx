import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pickaxe, Play, BookOpen, Send, UserCircle, LogOut, LogIn, Sliders } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasSave, loadFromDatabase } from "@/game/save";
import { randomSeed } from "@/game/rng";
import { telegramUserName } from "@/game/telegram";
import { useGame } from "@/game/store";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { signOut } from "@/lib/auth/client";

export function TitleScreen({ onNew, onContinue }: { onNew: () => void; onContinue: () => void }) {
  const seed = useGame((s) => s.seed);
  const isTg = useGame((s) => s.isTelegram);
  const [saved, setSaved] = useState(() => hasSave());
  const hello = telegramUserName();
  const user = useCurrentUser();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!saved) {
      void loadFromDatabase().then((dbSave) => {
        if (dbSave) setSaved(true);
      });
    }
  }, [saved]);

  return (
    <div className="absolute inset-0 z-30 flex flex-col">
      <img
        src="/game/title.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        crossOrigin="anonymous"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/70 to-bg/30" />

      {/* Top bar with user profile / login */}
      <div className="relative z-20 flex items-center justify-between p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-border/80 bg-surface/80 px-2.5 py-1 font-display text-xs tracking-wider text-accent">
            v1.2.0
          </span>
        </div>

        <div>
          {user ? (
            <div className="flex items-center gap-2 rounded-full border border-border bg-surface/90 px-3 py-1.5 shadow-md">
              {user.profileImageUrl ? (
                <img
                  src={user.profileImageUrl}
                  alt=""
                  className="size-5 rounded-full object-cover"
                />
              ) : (
                <UserCircle className="size-5 text-accent" />
              )}
              <span className="text-xs font-medium text-fg max-w-[120px] truncate sm:max-w-[200px]">
                {user.displayName || user.primaryEmail}
              </span>
              <button
                type="button"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  try {
                    await signOut();
                  } catch {
                    setSigningOut(false);
                  }
                }}
                className="ml-1 flex size-6 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-health transition-colors"
                title="Wyloguj się"
              >
                <LogOut className="size-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 rounded-full border border-accent/40 bg-surface/90 px-3.5 py-1.5 text-xs font-medium text-fg shadow-md transition-colors hover:border-accent hover:bg-surface-2"
            >
              <LogIn className="size-3.5 text-accent" />
              <span>Konto / Zaloguj</span>
            </Link>
          )}
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-end px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:justify-center sm:px-10">
        <p className="font-display text-sm tracking-wide text-accent">Sandbox 2D</p>
        <h1 className="mt-1 font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">TeraFaza</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-fg-muted">
          Kop ziemię, stawiaj bloki, wytapiaj rudę i przetrwaj noc. Oryginalny świat inspirowany klasycznym
          sandboxem — na telefon i jako Mini App w Telegramie.
        </p>
        {isTg && hello && (
          <p className="mt-2 text-xs text-fg-subtle">Witaj, {hello}. Gra otwarta w Telegramie.</p>
        )}
        <label className="mt-5 block max-w-xs text-xs text-fg-subtle">
          Ziarno świata
          <input
            value={seed}
            onChange={(e) => useGame.getState().patch({ seed: e.target.value || randomSeed() })}
            className="mt-1 h-11 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-fg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <div className="mt-5 flex max-w-sm flex-col gap-2">
          <Button size="lg" onClick={onNew} className="w-full font-display">
            <Play className="size-4" />
            Nowa gra
          </Button>
          {saved && (
            <Button size="lg" variant="secondary" onClick={onContinue} className="w-full">
              <Pickaxe className="size-4" />
              Kontynuuj
            </Button>
          )}
          <div className="grid grid-cols-3 gap-2">
            <Button variant="ghost" size="sm" onClick={() => useGame.getState().setPhase("settings")}>
              <Sliders className="size-3.5" />
              Ustawienia
            </Button>
            <Button variant="ghost" size="sm" onClick={() => useGame.getState().setPhase("howto")}>
              <BookOpen className="size-3.5" />
              Jak grać
            </Button>
            <Button variant="ghost" size="sm" onClick={() => useGame.getState().setPhase("telegram")}>
              <Send className="size-3.5" />
              Telegram
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

