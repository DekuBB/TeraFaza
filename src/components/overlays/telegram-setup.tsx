import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGame } from "@/game/store";

function CopyRow({ label, value }: { label: string; value: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="rounded-[var(--radius-md)] border border-border bg-bg p-3">
      <p className="text-[11px] text-fg-subtle">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate text-xs text-fg">{value}</code>
        <button
          type="button"
          className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-fg-muted hover:text-fg"
          aria-label="Kopiuj"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setOk(true);
              setTimeout(() => setOk(false), 1200);
            } catch {
              /* ignore */
            }
          }}
        >
          {ok ? <Check className="size-4 text-accent" /> : <Copy className="size-4" />}
        </button>
      </div>
    </div>
  );
}

export function TelegramSetup() {
  const origin = useMemo(() => (typeof window === "undefined" ? "" : window.location.origin), []);
  const [bot, setBot] = useState("");
  const isTg = useGame((s) => s.isTelegram);
  const link = bot ? `https://t.me/${bot.replace(/^@/, "")}?startapp=play` : "";

  return (
    <div className="absolute inset-0 z-30 overflow-y-auto bg-bg px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <p className="text-xs uppercase tracking-wide text-accent">Mini App</p>
        <h2 className="mt-1 font-display text-3xl text-fg">Podłącz bota</h2>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          TeraFaza działa jako Telegram Mini App. Nie potrzebujesz tokenu — wystarczy wskazać BotFatherowi adres
          gry. {isTg ? "Jesteś już w Telegramie." : "Po publikacji wklej publiczny adres poniżej."}
        </p>
        <ol className="mt-5 list-decimal space-y-3 pl-5 text-sm text-fg">
          <li>Otwórz @BotFather i stwórz bota poleceniem /newbot.</li>
          <li>Ustaw przycisk menu: /setmenubutton — URL to adres gry, tekst np. Graj.</li>
          <li>Albo Mini App: /newapp — wklej ten sam URL jako Web App URL.</li>
          <li>Otwórz bota i stuknij Graj. Gra odpali się w Telegramie na pełnym ekranie.</li>
        </ol>
        <div className="mt-5 flex flex-col gap-2">
          <CopyRow label="Adres gry (Web App URL)" value={origin || "adres po publikacji"} />
          <CopyRow label="BotFather — menu" value="/setmenubutton" />
          <CopyRow label="Tekst przycisku" value="Graj" />
        </div>
        <label className="mt-5 block text-xs text-fg-subtle">
          Nazwa bota (opcjonalnie, do linku)
          <input
            value={bot}
            onChange={(e) => setBot(e.target.value)}
            placeholder="np. terafaza_bot"
            className="mt-1 h-11 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-fg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        {link && <CopyRow label="Link startowy" value={link} />}
        <Button className="mt-6 w-full" onClick={() => useGame.getState().setPhase("title")}>
          Wróć
        </Button>
      </div>
    </div>
  );
}
