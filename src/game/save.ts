import { startingBag, startingHotbar, type Slot } from "./items";
import { captureDiff, type WorldData } from "./worldgen";

const KEY = "terafaza-save-v1";
const BACKUP = "terafaza-save-bak";
export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  seed: string;
  px: number;
  py: number;
  hp: number;
  maxHp: number;
  selected: number;
  hotbar: Slot[];
  bag: Slot[];
  time: number;
  hasWorkbench: boolean;
  hasFurnace: boolean;
  bossDefeated: boolean;
  fg: Record<string, number>;
  bg: Record<string, number>;
}

export function buildSave(
  world: WorldData,
  fg: Uint8Array,
  bg: Uint8Array,
  extra: Omit<SaveData, "version" | "seed" | "fg" | "bg"> & { seed: string },
): SaveData {
  return {
    version: SAVE_VERSION,
    seed: extra.seed,
    px: extra.px,
    py: extra.py,
    hp: extra.hp,
    maxHp: extra.maxHp,
    selected: extra.selected,
    hotbar: extra.hotbar,
    bag: extra.bag,
    time: extra.time,
    hasWorkbench: extra.hasWorkbench,
    hasFurnace: extra.hasFurnace,
    bossDefeated: extra.bossDefeated,
    fg: captureDiff(world.fg, fg),
    bg: captureDiff(world.bg, bg),
  };
}

export function writeSave(data: SaveData) {
  try {
    const prev = localStorage.getItem(KEY);
    if (prev) localStorage.setItem(BACKUP, prev);
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode / quota */
  }
}

export function readSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || parsed.version !== SAVE_VERSION || !parsed.seed) return null;
    return {
      ...parsed,
      hotbar: parsed.hotbar?.length === 10 ? parsed.hotbar : startingHotbar(),
      bag: parsed.bag?.length === 30 ? parsed.bag : startingBag(),
      fg: parsed.fg ?? {},
      bg: parsed.bg ?? {},
    };
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  try {
    return Boolean(localStorage.getItem(KEY));
  } catch {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
