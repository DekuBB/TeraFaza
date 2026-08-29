import { useSettings } from "./settings";

export interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  close?: () => void;
  disableVerticalSwipes?: () => void;
  enableClosingConfirmation?: () => void;
  setHeaderColor?: (c: string) => void;
  setBackgroundColor?: (c: string) => void;
  isExpanded?: boolean;
  initData?: string;
  initDataUnsafe?: { user?: { first_name?: string; username?: string }; start_param?: string };
  colorScheme?: "light" | "dark";
  HapticFeedback?: {
    impactOccurred: (s: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
    notificationOccurred: (s: "error" | "success" | "warning") => void;
  };
  openTelegramLink?: (url: string) => void;
  openLink?: (url: string) => void;
  sendData?: (data: string) => void;
  MainButton?: { hide: () => void };
  BackButton?: { hide: () => void };
}

export function getTelegram(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  const tg = (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
  if (!tg) return null;
  if (!tg.initData && !tg.initDataUnsafe?.user && !tg.isExpanded) {
    // Script loaded but not inside Telegram
    if (!/Telegram/i.test(navigator.userAgent) && !window.location.hash.includes("tgWebAppData")) {
      return null;
    }
  }
  return tg;
}

export function initTelegram(): TelegramWebApp | null {
  const tg = getTelegram();
  if (!tg) return null;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.("#0b1018");
    tg.setBackgroundColor?.("#0b1018");
    tg.disableVerticalSwipes?.();
    tg.enableClosingConfirmation?.();
    tg.MainButton?.hide();
  } catch {
    /* older clients */
  }
  return tg;
}

export function haptic(kind: "light" | "medium" | "heavy" | "craft" | "break" | "hit" = "light") {
  const vibSetting = useSettings.getState().vibration;
  if (vibSetting === "off") return;

  // Telegram Haptic Feedback
  try {
    const tgHaptic = getTelegram()?.HapticFeedback;
    if (tgHaptic) {
      if (kind === "craft") {
        tgHaptic.notificationOccurred("success");
      } else if (kind === "break" || kind === "hit") {
        tgHaptic.impactOccurred("heavy");
      } else {
        tgHaptic.impactOccurred(kind === "heavy" ? "heavy" : kind === "medium" ? "medium" : "light");
      }
    }
  } catch {
    /* ignore */
  }

  // Web Navigator Vibration API
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      let multiplier = 1;
      if (vibSetting === "light") multiplier = 0.6;
      if (vibSetting === "heavy") multiplier = 1.4;

      switch (kind) {
        case "light":
          navigator.vibrate(Math.round(15 * multiplier));
          break;
        case "medium":
          navigator.vibrate(Math.round(30 * multiplier));
          break;
        case "heavy":
          navigator.vibrate(Math.round(55 * multiplier));
          break;
        case "craft":
          // Pulsing double vibration pattern for crafting completed
          navigator.vibrate([
            Math.round(25 * multiplier),
            Math.round(30 * multiplier),
            Math.round(45 * multiplier),
          ]);
          break;
        case "break":
          navigator.vibrate([Math.round(40 * multiplier), Math.round(20 * multiplier), Math.round(20 * multiplier)]);
          break;
        case "hit":
          navigator.vibrate(Math.round(50 * multiplier));
          break;
      }
    }
  } catch {
    /* ignore */
  }
}

export function isTelegram(): boolean {
  return getTelegram() !== null;
}

export function telegramUserName(): string | null {
  const u = getTelegram()?.initDataUnsafe?.user;
  return u?.first_name ?? u?.username ?? null;
}
