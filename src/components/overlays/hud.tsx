import { Clock, Heart, Menu, Package } from "lucide-react";
import { ItemIcon } from "@/components/overlays/item-icon";
import { ITEMS } from "@/game/items";
import { useGame } from "@/game/store";

export function Hud() {
  const hp = useGame((s) => s.hp);
  const maxHp = useGame((s) => s.maxHp);
  const selected = useGame((s) => s.selected);
  const hotbar = useGame((s) => s.hotbar);
  const time = useGame((s) => s.time);
  const isNight = useGame((s) => s.isNight);
  const message = useGame((s) => s.message);
  const depthLabel = useGame((s) => s.depthLabel);
  const bossAlive = useGame((s) => s.bossAlive);
  const bossHp = useGame((s) => s.bossHp);
  const bossMax = useGame((s) => s.bossMax);
  const hour = Math.floor(((time * 24 + 4.5) % 24) * 10) / 10;
  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="pointer-events-auto absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] flex items-start gap-2">
        <div className="rounded-[var(--radius-lg)] border border-border bg-surface/90 px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-fg-muted">
            <Heart className="size-3.5 text-health" />
            <span className="font-medium tabular-nums text-fg">
              {Math.max(0, Math.ceil(hp))}/{maxHp}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-bg">
            <div
              className="h-full rounded-full bg-health transition-[width] duration-[var(--motion-quick)]"
              style={{ width: `${Math.max(0, (hp / maxHp) * 100)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-fg-subtle">
            <Clock className="size-3" />
            <span className="tabular-nums">
              {String(hh).padStart(2, "0")}:{String(mm).padStart(2, "0")}
            </span>
            <span>{isNight ? "Noc" : "Dzień"}</span>
            <span className="text-fg-muted">{depthLabel}</span>
          </div>
        </div>
      </div>

      <div className="pointer-events-auto absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex gap-2">
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface/90 text-fg"
          onClick={() => useGame.getState().setPhase("inventory")}
          aria-label="Ekwipunek"
        >
          <Package className="size-5" />
        </button>
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface/90 text-fg"
          onClick={() => useGame.getState().setPhase("paused")}
          aria-label="Menu"
        >
          <Menu className="size-5" />
        </button>
      </div>

      {bossAlive && (
        <div className="absolute left-1/2 top-16 w-[min(90%,20rem)] -translate-x-1/2 rounded-[var(--radius-md)] border border-border bg-surface/90 px-3 py-2">
          <p className="text-center font-display text-xs text-fg">Oko Fazy</p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-bg">
            <div className="h-full bg-health" style={{ width: `${(bossHp / bossMax) * 100}%` }} />
          </div>
        </div>
      )}

      {message && (
        <div className="absolute left-1/2 top-1/3 -translate-x-1/2 rounded-[var(--radius-md)] border border-border bg-surface/95 px-4 py-2 text-sm text-fg">
          {message}
        </div>
      )}

      <div className="pointer-events-auto absolute bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] left-1/2 flex -translate-x-1/2 gap-1 sm:bottom-4">
        {hotbar.map((slot, i) => {
          const active = i === selected;
          const def = slot.id ? ITEMS[slot.id] : null;
          return (
            <button
              key={i}
              type="button"
              onClick={() => useGame.getState().setSelected(i)}
              className={`relative flex size-11 items-center justify-center rounded-[var(--radius-sm)] border bg-surface/90 ${
                active ? "border-accent" : "border-border"
              }`}
              aria-label={def?.name ?? `Slot ${i + 1}`}
            >
              {slot.id && <ItemIcon id={slot.id} />}
              {slot.count > 1 && (
                <span className="absolute bottom-0.5 right-1 text-[10px] tabular-nums text-fg">
                  {slot.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
