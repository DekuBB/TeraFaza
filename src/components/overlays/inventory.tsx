import { useState, useMemo } from "react";
import {
  X,
  Hammer,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Flame,
  Wrench,
  PackageCheck,
  Layers,
  Sparkles,
  ArrowRightLeft,
  Heart,
  ChevronRight,
} from "lucide-react";
import { ItemIcon } from "@/components/overlays/item-icon";
import { Button } from "@/components/ui/button";
import { ITEMS, RECIPES, type ItemDef, type ItemId, type Slot } from "@/game/items";
import { tryCraft } from "@/game/craft";
import { countItem, useGame } from "@/game/store";
import { sfx } from "@/game/audio";

type RecipeCategory = "all" | "craftable" | "tools" | "building" | "materials" | "consumables";

interface SelectedSlotRef {
  pool: "hotbar" | "bag";
  index: number;
}

export function InventoryPanel() {
  const hotbar = useGame((s) => s.hotbar);
  const bag = useGame((s) => s.bag);
  const hasW = useGame((s) => s.hasWorkbench) || countItem("workbench") > 0;
  const hasF = useGame((s) => s.hasFurnace) || countItem("furnace") > 0;
  const selectedHotbarIdx = useGame((s) => s.selected);
  const hp = useGame((s) => s.hp);
  const maxHp = useGame((s) => s.maxHp);

  const [activeTab, setActiveTab] = useState<"inventory" | "crafting">("inventory");
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlotRef | null>({ pool: "hotbar", index: selectedHotbarIdx });
  const [recipeCategory, setRecipeCategory] = useState<RecipeCategory>("craftable");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecipeIdx, setSelectedRecipeIdx] = useState<number | null>(0);

  // Get currently inspected slot item
  const inspectedSlot = useMemo<Slot | null>(() => {
    if (!selectedSlot) return null;
    if (selectedSlot.pool === "hotbar") return hotbar[selectedSlot.index] ?? null;
    return bag[selectedSlot.index] ?? null;
  }, [selectedSlot, hotbar, bag]);

  const inspectedItem = useMemo<ItemDef | null>(() => {
    if (!inspectedSlot?.id) return null;
    return ITEMS[inspectedSlot.id] ?? null;
  }, [inspectedSlot]);

  // Handle slot click (Selection & Item swapping)
  const handleSlotClick = (pool: "hotbar" | "bag", index: number) => {
    sfx.mine();
    if (!selectedSlot) {
      setSelectedSlot({ pool, index });
      return;
    }

    // If clicking same slot, just re-select or deselect
    if (selectedSlot.pool === pool && selectedSlot.index === index) {
      return;
    }

    // If a slot was previously selected, swap items between them!
    useGame.getState().swapSlots(selectedSlot.pool, selectedSlot.index, pool, index);
    setSelectedSlot({ pool, index });
  };

  // Consume / Use item from inventory (e.g. potion / food)
  const handleUseItem = () => {
    if (!inspectedItem || !inspectedSlot?.id) return;
    if (inspectedItem.kind === "consumable" && inspectedItem.heal) {
      if (hp >= maxHp) {
        useGame.getState().toast("Masz pełne zdrowie!");
        return;
      }
      sfx.potion();
      useGame.getState().patch({ hp: Math.min(maxHp, hp + inspectedItem.heal) });
      useGame.getState().toast(`Uleczono +${inspectedItem.heal} PZ!`);
      
      // Decrement from selected slot
      if (selectedSlot?.pool === "hotbar") {
        const slot = hotbar[selectedSlot.index];
        if (slot) {
          slot.count--;
          if (slot.count <= 0) slot.id = null;
          useGame.getState().patch({ hotbar: [...hotbar] });
        }
      } else if (selectedSlot?.pool === "bag") {
        const slot = bag[selectedSlot.index];
        if (slot) {
          slot.count--;
          if (slot.count <= 0) slot.id = null;
          useGame.getState().patch({ bag: [...bag] });
        }
      }
    } else if (selectedSlot?.pool === "bag") {
      // Move to selected hotbar slot
      useGame.getState().swapSlots("bag", selectedSlot.index, "hotbar", selectedHotbarIdx);
      setSelectedSlot({ pool: "hotbar", index: selectedHotbarIdx });
      useGame.getState().toast(`Przeniesiono ${inspectedItem.name} do paska.`);
    }
  };

  // Filter recipes based on current resources, search query, and category
  const filteredRecipes = useMemo(() => {
    // Reference hotbar and bag for reactive resource re-evaluation
    const _invToken = hotbar.length + bag.length;
    if (_invToken === 0) return [];
    return RECIPES.map((recipe, originalIndex) => {
      const outDef = ITEMS[recipe.out.id as ItemId];
      const hasIngredients = recipe.ins.every((ing) => countItem(ing.id) >= ing.count);
      const hasStation =
        !recipe.station ||
        (recipe.station === "workbench" && hasW) ||
        (recipe.station === "furnace" && hasF);
      const canCraft = hasIngredients && hasStation;

      let category: RecipeCategory = "materials";
      if (outDef.kind === "tool" || outDef.kind === "weapon") category = "tools";
      else if (outDef.kind === "block" || outDef.kind === "furniture") category = "building";
      else if (outDef.kind === "consumable") category = "consumables";

      return {
        recipe,
        originalIndex,
        outDef,
        canCraft,
        hasIngredients,
        hasStation,
        category,
      };
    }).filter((item) => {
      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.outDef.name.toLowerCase().includes(q);
        const matchesIng = item.recipe.ins.some((ing) =>
          ITEMS[ing.id]?.name.toLowerCase().includes(q)
        );
        if (!matchesName && !matchesIng) return false;
      }

      // Filter by category
      if (recipeCategory === "craftable") return item.canCraft;
      if (recipeCategory === "all") return true;
      return item.category === recipeCategory;
    });
  }, [hasW, hasF, hotbar, bag, recipeCategory, searchQuery]);

  const activeRecipe = useMemo(() => {
    if (selectedRecipeIdx === null) return filteredRecipes[0] ?? null;
    return filteredRecipes.find((r) => r.originalIndex === selectedRecipeIdx) ?? filteredRecipes[0] ?? null;
  }, [selectedRecipeIdx, filteredRecipes]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-bg/80 p-2 sm:p-4 backdrop-blur-sm transition-all duration-300">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface shadow-2xl">
        {/* Modal Header */}
        <header className="flex items-center justify-between border-b border-border/80 px-4 py-3 bg-surface-2/60">
          <div className="flex items-center gap-3">
            <div className="flex rounded-[var(--radius-md)] border border-border bg-bg/60 p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab("inventory")}
                className={`flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === "inventory"
                    ? "bg-accent text-accent-fg shadow-sm"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                <Layers className="size-4" />
                Ekwipunek
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("crafting")}
                className={`flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeTab === "crafting"
                    ? "bg-accent text-accent-fg shadow-sm"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                <Hammer className="size-4" />
                Rzemiosło
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-fg-subtle">
              {hasW && <span className="flex items-center gap-1 text-emerald-400 font-medium">✓ Stół</span>}
              {hasF && <span className="flex items-center gap-1 text-amber-400 font-medium">✓ Piec</span>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <kbd className="hidden sm:inline-block rounded bg-bg px-2 py-0.5 text-[10px] font-mono text-fg-subtle border border-border">
              [I] Zamknij
            </kbd>
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-[var(--radius-md)] text-fg-muted hover:bg-bg hover:text-fg active:scale-95 transition-all"
              onClick={() => useGame.getState().setPhase("playing")}
              aria-label="Zamknij (Klawisz I / ESC)"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>

        {/* Tab Content */}
        {activeTab === "inventory" ? (
          <div className="flex flex-1 flex-col overflow-y-auto p-4 gap-4">
            {/* Slot Details Banner */}
            <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border/80 bg-surface-2/40 p-3">
              <div className="flex size-14 items-center justify-center rounded-[var(--radius-md)] border border-border bg-bg shadow-inner">
                {inspectedSlot?.id ? (
                  <ItemIcon id={inspectedSlot.id} size={36} />
                ) : (
                  <PackageCheck className="size-6 text-fg-subtle/40" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                {inspectedItem ? (
                  <>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base text-fg truncate">{inspectedItem.name}</h3>
                      <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-semibold text-accent uppercase">
                        {inspectedItem.kind}
                      </span>
                    </div>
                    <p className="text-xs text-fg-subtle">
                      Ilość w slocie: <span className="font-semibold text-fg">{inspectedSlot?.count}</span> · Max: {inspectedItem.stack}
                      {inspectedItem.heal ? ` · Leczy: +${inspectedItem.heal} PZ` : ""}
                      {inspectedItem.power ? ` · Moc: ${inspectedItem.power}` : ""}
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="font-display text-sm text-fg-muted">Wybierz slot</h3>
                    <p className="text-xs text-fg-subtle">Kliknij dowolny przedmiot, aby przenieść, zamienić lub użyć.</p>
                  </>
                )}
              </div>

              {inspectedItem && (
                <div className="flex items-center gap-2">
                  {inspectedItem.heal && (
                    <Button size="sm" onClick={handleUseItem} className="gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs">
                      <Heart className="size-3.5" /> Użyj
                    </Button>
                  )}
                  {selectedSlot?.pool === "bag" && (
                    <Button size="sm" variant="secondary" onClick={handleUseItem} className="gap-1 text-xs">
                      <ArrowRightLeft className="size-3.5" /> Do paska
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Hotbar Slots Section */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-fg">Pasek szybkiego wyboru (Klawisze 1-10)</span>
                <span className="text-[11px] text-fg-subtle">10 slotów</span>
              </div>
              <div className="grid grid-cols-10 gap-1.5">
                {hotbar.map((slot, i) => {
                  const isInspected = selectedSlot?.pool === "hotbar" && selectedSlot.index === i;
                  const isActiveHotbar = selectedHotbarIdx === i;
                  return (
                    <button
                      key={`h-${i}`}
                      type="button"
                      onClick={() => handleSlotClick("hotbar", i)}
                      className={`relative flex aspect-square items-center justify-center rounded-[var(--radius-sm)] border transition-all ${
                        isInspected
                          ? "border-accent ring-2 ring-accent bg-accent/20"
                          : isActiveHotbar
                          ? "border-amber-400/80 bg-surface-2 shadow-sm"
                          : "border-border bg-bg/90 hover:border-fg-subtle"
                      }`}
                    >
                      <span className="absolute top-0.5 left-1 text-[8px] font-mono text-fg-subtle">
                        {i === 9 ? 0 : i + 1}
                      </span>
                      {slot.id && <ItemIcon id={slot.id} size={24} />}
                      {slot.count > 1 && (
                        <span className="absolute bottom-0.5 right-1 text-[10px] font-bold tabular-nums text-fg">
                          {slot.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Backpack Slots Section */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-fg">Plecak</span>
                <span className="text-[11px] text-fg-subtle">30 slotów</span>
              </div>
              <div className="grid grid-cols-10 gap-1.5">
                {bag.map((slot, i) => {
                  const isInspected = selectedSlot?.pool === "bag" && selectedSlot.index === i;
                  return (
                    <button
                      key={`b-${i}`}
                      type="button"
                      onClick={() => handleSlotClick("bag", i)}
                      className={`relative flex aspect-square items-center justify-center rounded-[var(--radius-sm)] border transition-all ${
                        isInspected
                          ? "border-accent ring-2 ring-accent bg-accent/20"
                          : "border-border bg-bg/90 hover:border-fg-subtle"
                      }`}
                    >
                      {slot.id && <ItemIcon id={slot.id} size={24} />}
                      {slot.count > 1 && (
                        <span className="absolute bottom-0.5 right-1 text-[10px] font-bold tabular-nums text-fg">
                          {slot.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Crafting Panel with Resource Filters & Recipe Details */
          <div className="flex flex-1 flex-col overflow-hidden p-4 gap-3">
            {/* Filter Bar & Search */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setRecipeCategory("craftable")}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    recipeCategory === "craftable"
                      ? "bg-accent text-accent-fg shadow-sm font-semibold"
                      : "bg-surface-2 text-fg-muted hover:text-fg"
                  }`}
                >
                  <Sparkles className="size-3.5" /> Dostępne teraz
                </button>
                <button
                  type="button"
                  onClick={() => setRecipeCategory("all")}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    recipeCategory === "all"
                      ? "bg-accent text-accent-fg shadow-sm font-semibold"
                      : "bg-surface-2 text-fg-muted hover:text-fg"
                  }`}
                >
                  Wszystkie
                </button>
                <button
                  type="button"
                  onClick={() => setRecipeCategory("tools")}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    recipeCategory === "tools"
                      ? "bg-accent text-accent-fg shadow-sm font-semibold"
                      : "bg-surface-2 text-fg-muted hover:text-fg"
                  }`}
                >
                  Narzędzia
                </button>
                <button
                  type="button"
                  onClick={() => setRecipeCategory("building")}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    recipeCategory === "building"
                      ? "bg-accent text-accent-fg shadow-sm font-semibold"
                      : "bg-surface-2 text-fg-muted hover:text-fg"
                  }`}
                >
                  Budownictwo
                </button>
                <button
                  type="button"
                  onClick={() => setRecipeCategory("materials")}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    recipeCategory === "materials"
                      ? "bg-accent text-accent-fg shadow-sm font-semibold"
                      : "bg-surface-2 text-fg-muted hover:text-fg"
                  }`}
                >
                  Surowce
                </button>
              </div>

              {/* Search Box */}
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
                <input
                  type="text"
                  placeholder="Szukaj receptury..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-[var(--radius-md)] border border-border bg-bg py-1 pl-8 pr-3 text-xs text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Recipes Grid & Recipe Inspector */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-h-0">
              {/* Recipe List */}
              <div className="overflow-y-auto pr-1 flex flex-col gap-1.5 max-h-[45vh] md:max-h-[50vh]">
                {filteredRecipes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-8 text-center text-fg-subtle">
                    <Filter className="size-8 opacity-40 mb-2" />
                    <p className="text-xs">Brak receptur spełniających kryteria.</p>
                    <p className="text-[11px] text-fg-subtle mt-1">Zmień filtr na "Wszystkie" lub zbierz więcej surowców.</p>
                  </div>
                ) : (
                  filteredRecipes.map((item) => {
                    const isSelected = activeRecipe?.originalIndex === item.originalIndex;
                    return (
                      <button
                        key={item.originalIndex}
                        type="button"
                        onClick={() => setSelectedRecipeIdx(item.originalIndex)}
                        className={`flex items-center justify-between rounded-[var(--radius-md)] border p-2.5 text-left transition-all ${
                          isSelected
                            ? "border-accent bg-accent/15 ring-1 ring-accent"
                            : item.canCraft
                            ? "border-border bg-surface-2/80 hover:border-fg-subtle"
                            : "border-border/50 bg-surface-2/30 opacity-60 hover:opacity-80"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ItemIcon id={item.recipe.out.id as ItemId} size={28} />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-fg truncate">{item.outDef.name}</p>
                            <p className="text-[10px] text-fg-subtle truncate">
                              {item.recipe.ins.map((ing) => `${ITEMS[ing.id].name} ×${ing.count}`).join(", ")}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {item.canCraft ? (
                            <span className="flex items-center gap-1 rounded bg-emerald-950/60 border border-emerald-700/60 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                              <CheckCircle2 className="size-3" /> Można
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 rounded bg-rose-950/40 border border-rose-800/40 px-1.5 py-0.5 text-[10px] font-medium text-rose-400">
                              <XCircle className="size-3" /> Brak
                            </span>
                          )}
                          <ChevronRight className="size-4 text-fg-subtle" />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Selected Recipe Detail Card */}
              {activeRecipe ? (
                <div className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-surface-2/60 p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="flex size-12 items-center justify-center rounded-[var(--radius-md)] border border-border bg-bg shadow-inner">
                          <ItemIcon id={activeRecipe.recipe.out.id as ItemId} size={32} />
                        </div>
                        <div>
                          <h3 className="font-display text-base text-fg">{activeRecipe.outDef.name}</h3>
                          <p className="text-xs text-accent">
                            Ilość po wytworzeniu: ×{activeRecipe.recipe.out.count}
                          </p>
                        </div>
                      </div>

                      {activeRecipe.recipe.station && (
                        <div className="flex items-center gap-1 rounded-[var(--radius-sm)] border border-border bg-bg px-2 py-1 text-[11px] text-fg-muted">
                          {activeRecipe.recipe.station === "furnace" ? (
                            <>
                              <Flame className="size-3.5 text-amber-500" /> Piec
                            </>
                          ) : (
                            <>
                              <Wrench className="size-3.5 text-accent" /> Stół
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Ingredient Checklist */}
                    <div className="space-y-1.5 mt-4">
                      <p className="text-xs font-semibold text-fg-muted">Wymagane składniki:</p>
                      {activeRecipe.recipe.ins.map((ing) => {
                        const ingDef = ITEMS[ing.id];
                        const have = countItem(ing.id);
                        const isEnough = have >= ing.count;
                        return (
                          <div
                            key={ing.id}
                            className={`flex items-center justify-between rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs ${
                              isEnough
                                ? "border-emerald-800/50 bg-emerald-950/20 text-emerald-300"
                                : "border-rose-900/50 bg-rose-950/20 text-rose-300"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <ItemIcon id={ing.id} size={20} />
                              <span>{ingDef.name}</span>
                            </div>
                            <span className="tabular-nums font-mono font-semibold">
                              {have} / {ing.count} {isEnough ? "✔" : "✖"}
                            </span>
                          </div>
                        );
                      })}

                      {/* Station Requirement Check */}
                      {activeRecipe.recipe.station && (
                        <div
                          className={`flex items-center justify-between rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs ${
                            activeRecipe.hasStation
                              ? "border-emerald-800/50 bg-emerald-950/20 text-emerald-300"
                              : "border-amber-900/50 bg-amber-950/20 text-amber-300"
                          }`}
                        >
                          <span>Stanowisko: {activeRecipe.recipe.station === "furnace" ? "Piec hutniczy" : "Stół rzemieślniczy"}</span>
                          <span className="font-semibold">{activeRecipe.hasStation ? "Dostępne ✔" : "Wymagane ✖"}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Craft Button */}
                  <div className="mt-4 pt-3 border-t border-border/60 flex items-center gap-2">
                    <Button
                      className="flex-1 gap-2 font-semibold shadow-lg text-xs sm:text-sm py-2.5"
                      disabled={!activeRecipe.canCraft}
                      onClick={() => {
                        const ok = tryCraft(activeRecipe.originalIndex);
                        if (ok) {
                          useGame.getState().toast(`Wytworzono: ${activeRecipe.outDef.name}!`);
                        }
                      }}
                    >
                      <Hammer className="size-4" />
                      Wytwórz przedmiot
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <footer className="border-t border-border/80 px-4 py-2.5 bg-surface-2/40 flex items-center justify-between text-xs text-fg-subtle">
          <span>Klawisze [I] / [E] / [Tab] przełączają ekwipunek</span>
          <Button size="sm" variant="secondary" onClick={() => useGame.getState().setPhase("playing")}>
            Powrót do gry
          </Button>
        </footer>
      </div>
    </div>
  );
}
