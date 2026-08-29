import { useState } from "react";
import { Pickaxe, Play, BookOpen, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasSave } from "@/game/save";
import { randomSeed } from "@/game/rng";
import { telegramUserName } from "@/game/telegram";
import { useGame } from "@/game/store";

export function TitleScreen({ onNew, onContinue }: { onNew: () => void; onContinue: () => void }) {
  const seed = useGame((s) => s.seed);
  const isTg = useGame((s) => s.isTelegram);
  const [saved] = useState(() => hasSave());
  const hello = telegramUserName();

  return (
    <div className="absolute inset-0 z-30 flex flex-col">
      <img
        src="/game/title.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        crossOrigin="anonymous"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/70 to-bg/30" />
      <div className="relative z-10 flex flex-1 flex-col justify-end px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-10 sm:justify-center sm:px-10">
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
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => useGame.getState().setPhase("howto")}>
              <BookOpen className="size-4" />
              Jak grać
            </Button>
            <Button variant="ghost" onClick={() => useGame.getState().setPhase("telegram")}>
              <Send className="size-4" />
              Telegram
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
