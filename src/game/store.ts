import { create } from "zustand";
import { emptySlot, startingBag, startingHotbar, type ItemId, type Slot } from "./items";
import { randomSeed } from "./rng";

export type Phase = "title" | "playing" | "paused" | "inventory" | "telegram" | "howto" | "dead" | "win";

export interface TouchState {
  left: boolean;
  right: boolean;
  jump: boolean;
  down: boolean;
  use: boolean;
}

export interface GameHud {
  phase: Phase;
  hp: number;
  maxHp: number;
  selected: number;
  hotbar: Slot[];
  bag: Slot[];
  time: number;
  isNight: boolean;
  seed: string;
  message: string;
  depthLabel: string;
  hasWorkbench: boolean;
  hasFurnace: boolean;
  bossAlive: boolean;
  bossHp: number;
  bossMax: number;
  isTelegram: boolean;
  touch: TouchState;
  aimNx: number;
  aimNy: number;
}

const defaultHud = (): GameHud => ({
  phase: "title",
  hp: 100,
  maxHp: 100,
  selected: 0,
  hotbar: startingHotbar(),
  bag: startingBag(),
  time: 0.18,
  isNight: false,
  seed: randomSeed(),
  message: "",
  depthLabel: "Powierzchnia",
  hasWorkbench: false,
  hasFurnace: false,
  bossAlive: false,
  bossHp: 0,
  bossMax: 220,
  isTelegram: false,
  touch: { left: false, right: false, jump: false, down: false, use: false },
  aimNx: 1,
  aimNy: 0,
});

interface GameStore extends GameHud {
  setPhase: (phase: Phase) => void;
  patch: (p: Partial<GameHud>) => void;
  setTouch: (k: keyof TouchState, v: boolean) => void;
  setSelected: (i: number) => void;
  toast: (msg: string) => void;
  resetForNew: (seed: string) => void;
  loadHud: (p: Partial<GameHud>) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useGame = create<GameStore>((set) => ({
  ...defaultHud(),
  setPhase: (phase) => set({ phase }),
  patch: (p) => set(p),
  setTouch: (k, v) => set((s) => ({ touch: { ...s.touch, [k]: v } })),
  setSelected: (i) => set({ selected: ((i % 10) + 10) % 10 }),
  toast: (message) => {
    set({ message });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ message: "" }), 2200);
  },
  resetForNew: (seed) =>
    set({
      ...defaultHud(),
      seed,
      phase: "playing",
    }),
  loadHud: (p) => set({ ...p, phase: "playing" }),
}));

export function allSlots(): Slot[] {
  const s = useGame.getState();
  return [...s.hotbar, ...s.bag];
}

export function setAllSlots(hotbar: Slot[], bag: Slot[]) {
  useGame.setState({ hotbar, bag });
}

export function addItem(id: ItemId, count: number): boolean {
  const s = useGame.getState();
  const hotbar = s.hotbar.map((x) => ({ ...x }));
  const bag = s.bag.map((x) => ({ ...x }));
  const pools = [...hotbar, ...bag];
  let left = count;
  for (const slot of pools) {
    if (slot.id === id) {
      const room = 99 - slot.count;
      const n = Math.min(room, left);
      slot.count += n;
      left -= n;
      if (left <= 0) break;
    }
  }
  if (left > 0) {
    for (const slot of pools) {
      if (!slot.id) {
        slot.id = id;
        slot.count = left;
        left = 0;
        break;
      }
    }
  }
  useGame.setState({
    hotbar: pools.slice(0, 10),
    bag: pools.slice(10),
  });
  return left === 0;
}

export function consumeItem(id: ItemId, count: number): boolean {
  const s = useGame.getState();
  const pools = [...s.hotbar.map((x) => ({ ...x })), ...s.bag.map((x) => ({ ...x }))];
  let have = 0;
  for (const slot of pools) if (slot.id === id) have += slot.count;
  if (have < count) return false;
  let need = count;
  for (const slot of pools) {
    if (slot.id !== id) continue;
    const n = Math.min(slot.count, need);
    slot.count -= n;
    need -= n;
    if (slot.count <= 0) {
      slot.id = null;
      slot.count = 0;
    }
    if (need <= 0) break;
  }
  useGame.setState({ hotbar: pools.slice(0, 10), bag: pools.slice(10) });
  return true;
}

export function countItem(id: ItemId): number {
  const s = useGame.getState();
  return [...s.hotbar, ...s.bag].reduce((n, sl) => n + (sl.id === id ? sl.count : 0), 0);
}

export function selectedItem(): Slot {
  const s = useGame.getState();
  return s.hotbar[s.selected] ?? emptySlot();
}

export function consumeSelected(n = 1): void {
  const s = useGame.getState();
  const hotbar = s.hotbar.map((x) => ({ ...x }));
  const slot = hotbar[s.selected];
  if (!slot?.id) return;
  slot.count -= n;
  if (slot.count <= 0) {
    slot.id = null;
    slot.count = 0;
  }
  useGame.setState({ hotbar });
}
