import { X } from "lucide-react";
import { ItemIcon } from "@/components/overlays/item-icon";
import { Button } from "@/components/ui/button";
import { ITEMS, RECIPES, type ItemId, type Slot } from "@/game/items";
import { tryCraft } from "@/game/craft";
import { countItem, useGame } from "@/game/store";

function Cell({ slot, onClick }: { slot: Slot; onClick?: () => void }) {
  const def = slot.id ? ITEMS[slot.id] : null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex aspect-square items-center justify-center rounded-[var(--radius-sm)] border border-border bg-bg"
      aria-label={def?.name ?? "Pusty slot"}
    >
      {slot.id && <ItemIcon id={slot.id} size={26} />}
      {slot.count > 1 && (
        <span className="absolute bottom-0.5 right-1 text-[10px] tabular-nums text-fg">{slot.count}</span>
      )}
    </button>
  );
}

export function InventoryPanel() {
  const hotbar = useGame((s) => s.hotbar);
  const bag = useGame((s) => s.bag);
  const hasW = useGame((s) => s.hasWorkbench);
  const hasF = useGame((s) => s.hasFurnace);
  const selected = useGame((s) => s.selected);

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-bg/70 p-3 sm:items-center">
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl text-fg">Ekwipunek</h2>
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-[var(--radius-md)] text-fg-muted hover:text-fg"
            onClick={() => useGame.getState().setPhase("playing")}
            aria-label="Zamknij"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <p className="mb-2 text-xs text-fg-subtle">Pasek</p>
          <div className="grid grid-cols-10 gap-1">
            {hotbar.map((slot, i) => (
              <Cell key={`h${i}`} slot={slot} onClick={() => useGame.getState().setSelected(i)} />
            ))}
          </div>
          <p className="mb-2 mt-4 text-xs text-fg-subtle">Plecak</p>
          <div className="grid grid-cols-10 gap-1">
            {bag.map((slot, i) => (
              <Cell key={`b${i}`} slot={slot} />
            ))}
          </div>
          <p className="mb-2 mt-5 text-xs text-fg-subtle">
            Rzemiosło {hasW || countItem("workbench") ? "· stół" : ""} {hasF || countItem("furnace") ? "· piec" : ""}
          </p>
          <ul className="flex flex-col gap-1.5">
            {RECIPES.map((r, i) => {
              const out = r.out.id as ItemId;
              const ok = r.ins.every((ing) => countItem(ing.id) >= ing.count);
              const locked =
                (r.station === "workbench" && !hasW && countItem("workbench") <= 0) ||
                (r.station === "furnace" && !hasF && countItem("furnace") <= 0);
              return (
                <li key={i}>
                  <button
                    type="button"
                    disabled={!ok || locked}
                    onClick={() => tryCraft(i)}
                    className="flex w-full items-center gap-2 rounded-[var(--radius-md)] border border-border bg-bg px-2 py-2 text-left disabled:opacity-40"
                  >
                    <ItemIcon id={out} size={24} />
                    <span className="flex-1 text-xs text-fg">
                      {ITEMS[out].name}
                      <span className="mt-0.5 block text-[11px] text-fg-subtle">
                        {r.ins.map((ing) => `${ITEMS[ing.id].name} ×${ing.count}`).join(" · ")}
                        {r.station ? ` · ${r.station === "furnace" ? "piec" : "stół"}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[11px] text-fg-subtle">Wybrany slot paska: {selected + 1}</p>
        </div>
        <Button className="mt-3" variant="secondary" onClick={() => useGame.getState().setPhase("playing")}>
          Wróć do gry
        </Button>
      </div>
    </div>
  );
}
