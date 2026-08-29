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

export function haptic(kind: "light" | "medium" | "heavy" = "light") {
  try {
    getTelegram()?.HapticFeedback?.impactOccurred(kind);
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
