import { create } from "zustand";
import { emptySlot, startingBag, startingHotbar, type ItemId, type Slot } from "./items";
import { randomSeed } from "./rng";

export type Phase = "title" | "playing" | "paused" | "inventory" | "settings" | "telegram" | "howto" | "dead" | "win";

export interface TouchState {
  left: boolean;
  right: boolean;
  jump: boolean;
  down: boolean;
  use: boolean;
  analogX: number;
  analogY: number;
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
  lastSavedAt: string;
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
  touch: { left: false, right: false, jump: false, down: false, use: false, analogX: 0, analogY: 0 },
  aimNx: 1,
  aimNy: 0,
  lastSavedAt: "",
});

interface GameStore extends GameHud {
  setPhase: (phase: Phase) => void;
  patch: (p: Partial<GameHud>) => void;
  setTouch: (k: keyof TouchState, v: boolean) => void;
  setAnalogTouch: (analogX: number, analogY: number) => void;
  setSelected: (i: number) => void;
  toast: (msg: string) => void;
  resetForNew: (seed: string) => void;
  loadHud: (p: Partial<GameHud>) => void;
  swapSlots: (fromPool: "hotbar" | "bag", fromIdx: number, toPool: "hotbar" | "bag", toIdx: number) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useGame = create<GameStore>((set) => ({
  ...defaultHud(),
  setPhase: (phase) => set({ phase }),
  patch: (p) => set(p),
  setTouch: (k, v) => set((s) => ({ touch: { ...s.touch, [k]: v } })),
  setAnalogTouch: (analogX, analogY) =>
    set((s) => ({
      touch: {
        ...s.touch,
        analogX,
        analogY,
        left: analogX < -0.3,
        right: analogX > 0.3,
        down: analogY > 0.6,
      },
    })),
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
  swapSlots: (fromPool, fromIdx, toPool, toIdx) =>
    set((s) => {
      const hotbar = s.hotbar.map((x) => ({ ...x }));
      const bag = s.bag.map((x) => ({ ...x }));

      const getSlot = (pool: "hotbar" | "bag", idx: number) => (pool === "hotbar" ? hotbar[idx] : bag[idx]);
      const setSlot = (pool: "hotbar" | "bag", idx: number, slot: Slot) => {
        if (pool === "hotbar") hotbar[idx] = slot;
        else bag[idx] = slot;
      };

      const fromSlot = getSlot(fromPool, fromIdx);
      const toSlot = getSlot(toPool, toIdx);

      if (!fromSlot || !toSlot) return {};

      // If both slots contain the same item and toSlot has room, stack them
      if (fromSlot.id && toSlot.id && fromSlot.id === toSlot.id) {
        const space = 99 - toSlot.count;
        const move = Math.min(space, fromSlot.count);
        toSlot.count += move;
        fromSlot.count -= move;
        if (fromSlot.count <= 0) {
          fromSlot.id = null;
          fromSlot.count = 0;
        }
        setSlot(fromPool, fromIdx, fromSlot);
        setSlot(toPool, toIdx, toSlot);
      } else {
        // Otherwise swap
        setSlot(fromPool, fromIdx, { ...toSlot });
        setSlot(toPool, toIdx, { ...fromSlot });
      }

      return { hotbar, bag };
    }),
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
