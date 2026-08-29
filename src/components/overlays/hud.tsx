import { Clock, Cloud, Heart, Menu, Package, Trees, Mountain, Apple, ShieldAlert, Sliders } from "lucide-react";
import { ItemIcon } from "@/components/overlays/item-icon";
import { ITEMS } from "@/game/items";
import { countItem, useGame } from "@/game/store";
import { useSettings } from "@/game/settings";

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
  const lastSavedAt = useGame((s) => s.lastSavedAt);
  const showCoordinates = useSettings((s) => s.showCoordinates);

  const hour = Math.floor(((time * 24 + 4.5) % 24) * 10) / 10;
  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);

  // Resource counts for persistent top-bar HUD overlay
  const woodCount = countItem("wood");
  const stoneCount = countItem("stone");
  const foodCount = countItem("mushroom") + countItem("potion");

  const selectedSlot = hotbar[selected];
  const selectedItemDef = selectedSlot?.id ? ITEMS[selectedSlot.id] : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-1.5 sm:p-3">
      {/* Persistent Top Bar Header */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pt-[env(safe-area-inset-top,0px)]">
        {/* Left section: Health, Clock, Depth & Auto-save Status */}
        <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-border bg-surface/90 p-1.5 sm:p-2.5 shadow-md backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs">
            <Heart className="size-3.5 sm:size-4 text-health animate-pulse" />
            <span className="font-semibold tabular-nums text-fg">
              {Math.max(0, Math.ceil(hp))} <span className="text-fg-subtle">/ {maxHp}</span>
            </span>
          </div>
          
          <div className="h-1.5 sm:h-2 w-24 sm:w-36 overflow-hidden rounded-full bg-bg/90 p-0.5">
            <div
              className="h-full rounded-full bg-health transition-[width] duration-[var(--motion-quick)]"
              style={{ width: `${Math.max(0, (hp / maxHp) * 100)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-[11px] text-fg-subtle">
            <div className="flex items-center gap-1">
              <Clock className="size-2.5 sm:size-3 text-fg-muted" />
              <span className="tabular-nums font-mono text-fg-muted">
                {String(hh).padStart(2, "0")}:{String(mm).padStart(2, "0")}
              </span>
              <span className={`px-1 rounded text-[9px] sm:text-[10px] ${isNight ? "bg-indigo-950 text-indigo-300" : "bg-amber-950/60 text-amber-300"}`}>
                {isNight ? "Noc" : "Dzień"}
              </span>
            </div>
            <span className="font-medium text-accent">{depthLabel}</span>
            {showCoordinates && (
              <span className="font-mono text-[9px] text-fg-subtle hidden xs:inline">
                [Głębokość]
              </span>
            )}
            {useSettings.getState().showFps && (
              <span className="font-mono text-[9px] bg-surface-2 px-1 py-0.5 rounded text-emerald-400 border border-border">
                60 FPS
              </span>
            )}
            {lastSavedAt && (
              <span className="hidden md:inline-flex items-center gap-1 text-[10px] text-fg-subtle" title="Zapisano w bazie">
                <Cloud className="size-2.5 text-accent" />
                <span>{lastSavedAt}</span>
              </span>
            )}
          </div>
        </div>

        {/* Center section: Persistent Resources Tracker (Wood, Stone, Food) */}
        <div className="flex items-center gap-1 sm:gap-2 rounded-[var(--radius-lg)] border border-border bg-surface/90 p-1 sm:p-1.5 shadow-md backdrop-blur-md">
          {/* Wood count */}
          <div
            className="flex items-center gap-1 rounded-[var(--radius-md)] border border-amber-800/50 bg-amber-950/40 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold text-amber-300"
            title="Drewno"
          >
            <Trees className="size-3 sm:size-4 text-amber-400" />
            <span className="text-[10px] sm:text-xs text-amber-200/70 hidden md:inline">Drewno:</span>
            <span className="tabular-nums text-amber-100">{woodCount}</span>
          </div>

          {/* Stone count */}
          <div
            className="flex items-center gap-1 rounded-[var(--radius-md)] border border-slate-700/60 bg-slate-900/60 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold text-slate-300"
            title="Kamień"
          >
            <Mountain className="size-3 sm:size-4 text-slate-400" />
            <span className="text-[10px] sm:text-xs text-slate-400 hidden md:inline">Kamień:</span>
            <span className="tabular-nums text-slate-100">{stoneCount}</span>
          </div>

          {/* Food / Consumables count */}
          <div
            className="flex items-center gap-1 rounded-[var(--radius-md)] border border-emerald-800/50 bg-emerald-950/40 px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold text-emerald-300"
            title="Żywność i Mikstury"
          >
            <Apple className="size-3 sm:size-4 text-emerald-400" />
            <span className="text-[10px] sm:text-xs text-emerald-300/70 hidden md:inline">Żywność:</span>
            <span className="tabular-nums text-emerald-100">{foodCount}</span>
          </div>
        </div>

        {/* Right section: Action Buttons (Inventory, Settings & Menu) */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            className="group flex h-8 sm:h-10 items-center gap-1 rounded-[var(--radius-md)] border border-border bg-surface/90 px-2 sm:px-3 text-fg shadow-md hover:border-accent hover:bg-surface active:scale-95 transition-all"
            onClick={() => useGame.getState().setPhase("inventory")}
            aria-label="Otwórz ekwipunek (Klawisz I)"
          >
            <Package className="size-3.5 sm:size-4 text-accent group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline text-xs font-medium">Ekwipunek</span>
            <kbd className="hidden md:inline-block rounded bg-bg px-1.5 py-0.5 text-[10px] font-mono text-fg-subtle border border-border">
              I
            </kbd>
          </button>

          <button
            type="button"
            className="flex size-8 sm:size-10 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface/90 text-fg shadow-md hover:border-accent hover:bg-surface active:scale-95 transition-all"
            onClick={() => useGame.getState().setPhase("settings")}
            aria-label="Ustawienia"
            title="Ustawienia gry"
          >
            <Sliders className="size-3.5 sm:size-4 text-accent" />
          </button>

          <button
            type="button"
            className="flex size-8 sm:size-10 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface/90 text-fg shadow-md hover:border-border hover:bg-surface active:scale-95 transition-all"
            onClick={() => useGame.getState().setPhase("paused")}
            aria-label="Pauza / Menu (Klawisz ESC)"
          >
            <Menu className="size-3.5 sm:size-4" />
          </button>
        </div>
      </header>

      {/* Boss Health Bar */}
      {bossAlive && (
        <div className="pointer-events-auto self-center w-[min(92%,22rem)] rounded-[var(--radius-lg)] border border-red-800/80 bg-surface/95 p-2 sm:p-3 shadow-xl backdrop-blur-md animate-bounce-short">
          <div className="flex items-center justify-between text-xs text-red-300 font-display">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="size-3.5 sm:size-4 text-health" />
              OKO FAZY
            </span>
            <span className="tabular-nums font-mono text-[11px] sm:text-xs">
              {Math.max(0, Math.ceil(bossHp))} / {bossMax}
            </span>
          </div>
          <div className="mt-1.5 h-2 sm:h-2.5 overflow-hidden rounded-full bg-bg">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-[width] duration-150"
              style={{ width: `${Math.max(0, (bossHp / bossMax) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Floating System Messages / Toast */}
      {message && (
        <div className="pointer-events-none self-center rounded-[var(--radius-md)] border border-accent/60 bg-surface/95 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium text-fg shadow-lg backdrop-blur-md animate-fade-in">
          {message}
        </div>
      )}

      {/* Bottom section: Selected Item Label & Hotbar */}
      <footer className="pointer-events-auto flex flex-col items-center gap-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        {selectedItemDef && (
          <div className="rounded-full border border-border/80 bg-surface/80 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-fg-muted backdrop-blur-sm">
            {selectedItemDef.name} {selectedSlot.count > 1 ? `(${selectedSlot.count})` : ""}
          </div>
        )}

        <div className="flex max-w-full overflow-x-auto p-1 gap-1 sm:gap-1.5 rounded-[var(--radius-lg)] border border-border/60 bg-surface/80 backdrop-blur-md shadow-lg scrollbar-none">
          {hotbar.map((slot, i) => {
            const active = i === selected;
            const def = slot.id ? ITEMS[slot.id] : null;
            return (
              <button
                key={i}
                type="button"
                onClick={() => useGame.getState().setSelected(i)}
                className={`relative flex size-8 sm:size-11 flex-shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition-all ${
                  active
                    ? "border-accent bg-accent/20 ring-2 ring-accent/50 scale-105"
                    : "border-border/80 bg-surface-2/90 hover:border-border hover:bg-surface-2"
                }`}
                aria-label={def?.name ?? `Slot ${i + 1}`}
              >
                <span className="absolute top-0.5 left-0.5 text-[8px] sm:text-[9px] font-mono text-fg-subtle">
                  {i === 9 ? 0 : i + 1}
                </span>
                {slot.id && <ItemIcon id={slot.id} size={20} />}
                {slot.count > 1 && (
                  <span className="absolute bottom-0.5 right-0.5 text-[9px] sm:text-[10px] font-bold tabular-nums text-fg drop-shadow-sm">
                    {slot.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
