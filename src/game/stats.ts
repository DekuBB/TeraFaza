import { create } from "zustand";

export interface GameStats {
  blocksMined: number;
  enemiesKilled: number;
  bossesDefeated: number;
  itemsCrafted: number;
  distanceTraveled: number; // in blocks / meters
  jumpsCount: number;
  potionsUsed: number;
  playtimeSeconds: number;
  deathsCount: number;
  itemsCollected: number;
}

const STATS_KEY = "terafaza_stats_v1";

const defaultStats: GameStats = {
  blocksMined: 0,
  enemiesKilled: 0,
  bossesDefeated: 0,
  itemsCrafted: 0,
  distanceTraveled: 0,
  jumpsCount: 0,
  potionsUsed: 0,
  playtimeSeconds: 0,
  deathsCount: 0,
  itemsCollected: 0,
};

function loadStats(): GameStats {
  if (typeof window === "undefined") return defaultStats;
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return defaultStats;
    return { ...defaultStats, ...JSON.parse(raw) };
  } catch {
    return defaultStats;
  }
}

interface StatsStore extends GameStats {
  recordMine: (count?: number) => void;
  recordKill: (isBoss?: boolean) => void;
  recordCraft: (count?: number) => void;
  recordDistance: (blocks: number) => void;
  recordJump: () => void;
  recordPotion: () => void;
  recordDeath: () => void;
  recordPickup: (count?: number) => void;
  tickPlaytime: (seconds?: number) => void;
  resetStats: () => void;
  loadStatsData: (stats: Partial<GameStats>) => void;
}

export const useStats = create<StatsStore>((set) => ({
  ...loadStats(),
  recordMine: (count = 1) =>
    set((s) => {
      const next = { ...s, blocksMined: s.blocksMined + count };
      saveToStorage(next);
      return { blocksMined: next.blocksMined };
    }),
  recordKill: (isBoss = false) =>
    set((s) => {
      const next = {
        ...s,
        enemiesKilled: s.enemiesKilled + 1,
        bossesDefeated: isBoss ? s.bossesDefeated + 1 : s.bossesDefeated,
      };
      saveToStorage(next);
      return { enemiesKilled: next.enemiesKilled, bossesDefeated: next.bossesDefeated };
    }),
  recordCraft: (count = 1) =>
    set((s) => {
      const next = { ...s, itemsCrafted: s.itemsCrafted + count };
      saveToStorage(next);
      return { itemsCrafted: next.itemsCrafted };
    }),
  recordDistance: (blocks) =>
    set((s) => {
      const next = { ...s, distanceTraveled: s.distanceTraveled + Math.abs(blocks) };
      // Save periodically or on unmount
      return { distanceTraveled: next.distanceTraveled };
    }),
  recordJump: () =>
    set((s) => {
      const next = { ...s, jumpsCount: s.jumpsCount + 1 };
      saveToStorage(next);
      return { jumpsCount: next.jumpsCount };
    }),
  recordPotion: () =>
    set((s) => {
      const next = { ...s, potionsUsed: s.potionsUsed + 1 };
      saveToStorage(next);
      return { potionsUsed: next.potionsUsed };
    }),
  recordDeath: () =>
    set((s) => {
      const next = { ...s, deathsCount: s.deathsCount + 1 };
      saveToStorage(next);
      return { deathsCount: next.deathsCount };
    }),
  recordPickup: (count = 1) =>
    set((s) => {
      const next = { ...s, itemsCollected: s.itemsCollected + count };
      saveToStorage(next);
      return { itemsCollected: next.itemsCollected };
    }),
  tickPlaytime: (seconds = 1) =>
    set((s) => {
      const next = { ...s, playtimeSeconds: s.playtimeSeconds + seconds };
      if (next.playtimeSeconds % 5 === 0) {
        saveToStorage(next);
      }
      return { playtimeSeconds: next.playtimeSeconds };
    }),
  resetStats: () =>
    set(() => {
      saveToStorage(defaultStats);
      return { ...defaultStats };
    }),
  loadStatsData: (data) =>
    set((s) => {
      const next = { ...s, ...data };
      saveToStorage(next);
      return next;
    }),
}));

function saveToStorage(stats: GameStats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    /* ignore */
  }
}
