import { create } from "zustand";

export type ControlStyle = "joystick" | "dpad";
export type ControlSize = "small" | "medium" | "large";
export type VibrationStrength = "off" | "light" | "medium" | "heavy";
export type PerformanceMode = "high" | "low";

export interface KeyBindings {
  left: string; // default "KeyA"
  right: string; // default "KeyD"
  jump: string; // default "Space"
  down: string; // default "KeyS"
  use: string; // default "KeyJ"
  inventory: string; // default "KeyE"
  heal: string; // default "KeyH"
  pause: string; // default "Escape"
}

export interface GameSettings {
  // Mobile / Controls
  controlStyle: ControlStyle;
  controlSize: ControlSize;
  controlsOpacity: number; // 0.3 to 1.0
  vibration: VibrationStrength;
  showPortraitWarning: boolean;

  // Desktop Keybindings
  keybindings: KeyBindings;
  
  // Audio (Master, SFX, BGM)
  muted: boolean;
  masterVolume: number; // 0 to 1
  sfxEnabled: boolean;
  sfxVolume: number; // 0 to 1
  musicEnabled: boolean;
  musicVolume: number; // 0 to 1

  // Graphics & Performance
  performanceMode: PerformanceMode; // "high" | "low"
  defaultZoom: number; // 1.0 to 2.5
  screenShake: boolean;
  showCoordinates: boolean;
  showFps: boolean;
  
  // Gameplay & Sync
  activeSlot: number; // 1, 2, 3
  autoSaveInterval: number; // in seconds, e.g. 60
}

const SETTINGS_KEY = "terafaza_settings_v2";

export const defaultKeybindings: KeyBindings = {
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  down: "KeyS",
  use: "KeyJ",
  inventory: "KeyE",
  heal: "KeyH",
  pause: "Escape",
};

export const defaultSettings: GameSettings = {
  controlStyle: "joystick",
  controlSize: "medium",
  controlsOpacity: 0.85,
  vibration: "medium",
  showPortraitWarning: true,
  keybindings: { ...defaultKeybindings },
  muted: false,
  masterVolume: 0.8,
  sfxEnabled: true,
  sfxVolume: 0.9,
  musicEnabled: true,
  musicVolume: 0.65,
  performanceMode: "high",
  defaultZoom: 1.8,
  screenShake: true,
  showCoordinates: false,
  showFps: false,
  activeSlot: 1,
  autoSaveInterval: 60,
};

function loadSettings(): GameSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) || localStorage.getItem("terafaza_settings_v1");
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw);
    return {
      ...defaultSettings,
      ...parsed,
      keybindings: {
        ...defaultKeybindings,
        ...(parsed.keybindings || {}),
      },
    };
  } catch {
    return defaultSettings;
  }
}

interface SettingsStore extends GameSettings {
  update: (patch: Partial<GameSettings>) => void;
  updateKeybinding: (action: keyof KeyBindings, code: string) => void;
  resetKeybindings: () => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>((set) => ({
  ...loadSettings(),
  update: (patch) =>
    set((state) => {
      const next = { ...state, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return patch;
    }),
  updateKeybinding: (action, code) =>
    set((state) => {
      const nextKeys = { ...state.keybindings, [action]: code };
      const next = { ...state, keybindings: nextKeys };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return { keybindings: nextKeys };
    }),
  resetKeybindings: () =>
    set((state) => {
      const next = { ...state, keybindings: { ...defaultKeybindings } };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return { keybindings: { ...defaultKeybindings } };
    }),
  reset: () =>
    set(() => {
      try {
        localStorage.removeItem(SETTINGS_KEY);
      } catch {
        /* ignore */
      }
      return { ...defaultSettings };
    }),
}));
