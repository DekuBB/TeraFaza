import { startingBag, startingHotbar, type Slot } from "./items";
import { captureDiff, type WorldData } from "./worldgen";
import { useSettings } from "./settings";
import { type GameStats } from "./stats";

const BASE_KEY = "terafaza-save-v1";
const BACKUP_KEY = "terafaza-save-bak";
const CLIENT_ID_KEY = "terafaza-client-id";
export const SAVE_VERSION = 1;

export function getSlotKey(slot?: number): string {
  const s = slot ?? useSettings.getState().activeSlot ?? 1;
  return s === 1 ? BASE_KEY : `${BASE_KEY}-slot-${s}`;
}

export function getClientId(): string {
  try {
    let id = localStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id = "c_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now();
      localStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    return "guest_client";
  }
}

export interface SaveData {
  version: number;
  seed: string;
  slot?: number;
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
  stats?: Partial<GameStats>;
  updatedAt?: string;
}

export interface SlotSummary {
  slot: number;
  exists: boolean;
  seed?: string;
  hp?: number;
  maxHp?: number;
  time?: number;
  updatedAt?: string;
  hasWorkbench?: boolean;
  hasFurnace?: boolean;
  bossDefeated?: boolean;
}

export function buildSave(
  world: WorldData,
  fg: Uint8Array,
  bg: Uint8Array,
  extra: Omit<SaveData, "version" | "seed" | "fg" | "bg"> & { seed: string; stats?: Partial<GameStats> },
): SaveData {
  return {
    version: SAVE_VERSION,
    slot: useSettings.getState().activeSlot || 1,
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
    stats: extra.stats,
    updatedAt: new Date().toISOString(),
  };
}

export function writeSave(data: SaveData, slot?: number) {
  try {
    const key = getSlotKey(slot);
    const prev = localStorage.getItem(key);
    if (prev) localStorage.setItem(`${BACKUP_KEY}-${slot ?? 1}`, prev);
    const payload = { ...data, updatedAt: new Date().toISOString() };
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    /* private mode / quota */
  }
}

export async function saveToDatabase(data: SaveData, slot?: number): Promise<{ success: boolean; message?: string; savedAt?: string }> {
  try {
    const s = slot ?? useSettings.getState().activeSlot ?? 1;
    const clientId = getClientId();
    const res = await fetch("/api/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ save: { ...data, slot: s }, clientId: `${clientId}_slot${s}` }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Błąd serwera" }));
      return { success: false, message: err.error || "Błąd zapisu w chmurze" };
    }
    const json = await res.json();
    return { success: Boolean(json.success), savedAt: json.savedAt || new Date().toLocaleTimeString() };
  } catch (err) {
    console.warn("[saveToDatabase] Cloud save error:", err);
    return { success: false, message: "Brak połączenia z chmurą" };
  }
}

export async function loadFromDatabase(slot?: number): Promise<SaveData | null> {
  try {
    const s = slot ?? useSettings.getState().activeSlot ?? 1;
    const clientId = getClientId();
    const res = await fetch(`/api/save?id=client_${clientId}_slot${s}`);
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.save) return null;
    return {
      ...json.save,
      hotbar: json.save.hotbar?.length === 10 ? json.save.hotbar : startingHotbar(),
      bag: json.save.bag?.length === 30 ? json.save.bag : startingBag(),
      fg: json.save.fg ?? {},
      bg: json.save.bg ?? {},
    };
  } catch (err) {
    console.warn("[loadFromDatabase] Cloud load error:", err);
    return null;
  }
}

export function readSave(slot?: number): SaveData | null {
  try {
    const key = getSlotKey(slot);
    const raw = localStorage.getItem(key);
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

export function hasSave(slot?: number): boolean {
  try {
    return Boolean(localStorage.getItem(getSlotKey(slot)));
  } catch {
    return false;
  }
}

export function clearSave(slot?: number) {
  try {
    localStorage.removeItem(getSlotKey(slot));
  } catch {
    /* ignore */
  }
}

export function getSlotSummaries(): SlotSummary[] {
  const slots: SlotSummary[] = [];
  for (let s = 1; s <= 3; s++) {
    const save = readSave(s);
    if (save) {
      slots.push({
        slot: s,
        exists: true,
        seed: save.seed,
        hp: save.hp,
        maxHp: save.maxHp,
        time: save.time,
        updatedAt: save.updatedAt,
        hasWorkbench: save.hasWorkbench,
        hasFurnace: save.hasFurnace,
        bossDefeated: save.bossDefeated,
      });
    } else {
      slots.push({
        slot: s,
        exists: false,
      });
    }
  }
  return slots;
}

export function copySlot(fromSlot: number, toSlot: number): boolean {
  try {
    const source = readSave(fromSlot);
    if (!source) return false;
    writeSave(source, toSlot);
    return true;
  } catch {
    return false;
  }
}
