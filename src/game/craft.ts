import { ITEMS, RECIPES } from "./items";
import { sfx } from "./audio";
import { haptic } from "./telegram";
import { addItem, consumeItem, countItem, useGame } from "./store";
import { useStats } from "./stats";

export function tryCraft(index: number): boolean {
  const rec = RECIPES[index];
  if (!rec || !rec.out.id) return false;
  const s = useGame.getState();
  if (rec.station === "workbench" && !s.hasWorkbench && countItem("workbench") <= 0) {
    s.toast("Potrzebny stół rzemieślniczy");
    return false;
  }
  if (rec.station === "furnace" && !s.hasFurnace && countItem("furnace") <= 0) {
    s.toast("Potrzebny piec");
    return false;
  }
  for (const ing of rec.ins) {
    if (countItem(ing.id) < ing.count) {
      s.toast("Brak składników");
      return false;
    }
  }
  for (const ing of rec.ins) consumeItem(ing.id, ing.count);
  addItem(rec.out.id, rec.out.count);
  if (rec.out.id === "workbench") useGame.getState().patch({ hasWorkbench: true });
  if (rec.out.id === "furnace") useGame.getState().patch({ hasFurnace: true });
  sfx.craft();
  haptic("craft");
  useStats.getState().recordCraft(rec.out.count);
  s.toast("Stworzono: " + ITEMS[rec.out.id].name);
  return true;
}
