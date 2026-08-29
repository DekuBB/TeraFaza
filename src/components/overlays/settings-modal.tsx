import { useState, useEffect } from "react";
import {
  Gamepad2,
  Volume2,
  VolumeX,
  Smartphone,
  Eye,
  Save,
  RotateCcw,
  Check,
  Upload,
  Copy,
  Vibrate,
  Sliders,
  X,
  BarChart3,
  Keyboard,
  Cloud,
  Loader2,
  Zap,
  BatteryCharging,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useSettings,
  defaultKeybindings,
  type ControlSize,
  type VibrationStrength,
  type KeyBindings,
} from "@/game/settings";
import { sfx } from "@/game/audio";
import { haptic } from "@/game/telegram";
import { useGame } from "@/game/store";
import { useStats } from "@/game/stats";
import {
  readSave,
  writeSave,
  saveToDatabase,
  getSlotSummaries,
  clearSave,
  type SlotSummary,
} from "@/game/save";

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const settings = useSettings();
  const stats = useStats();
  const [activeTab, setActiveTab] = useState<"controls" | "audio" | "graphics" | "stats" | "save">("controls");
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [rebindAction, setRebindAction] = useState<keyof KeyBindings | null>(null);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [cloudResult, setCloudResult] = useState<{ success: boolean; message: string } | null>(null);
  const [slotSummaries, setSlotSummaries] = useState<SlotSummary[]>([]);

  useEffect(() => {
    setSlotSummaries(getSlotSummaries());
  }, [settings.activeSlot]);

  // Keybinding capture listener
  useEffect(() => {
    if (!rebindAction) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Don't bind Escape to normal actions unless desired, or allow Escape to cancel
      if (e.code === "Escape" && rebindAction !== "pause") {
        setRebindAction(null);
        return;
      }

      settings.updateKeybinding(rebindAction, e.code);
      sfx.craft();
      setRebindAction(null);
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [rebindAction, settings]);

  const handleTestHaptic = () => {
    sfx.craft();
    haptic("craft");
  };

  const handleTestSound = () => {
    sfx.pickup();
  };

  const handleManualCloudSave = async () => {
    setCloudSaving(true);
    setCloudResult(null);

    const s = useGame.getState();
    const currentSave = readSave(settings.activeSlot);

    if (!currentSave && s.phase === "title") {
      setCloudSaving(false);
      setCloudResult({ success: false, message: "Brak aktywnej gry do zapisania!" });
      return;
    }

    const payload = currentSave || {
      version: 1,
      seed: s.seed,
      px: 100,
      py: 100,
      hp: s.hp,
      maxHp: s.maxHp,
      selected: s.selected,
      hotbar: s.hotbar,
      bag: s.bag,
      time: s.time,
      hasWorkbench: s.hasWorkbench,
      hasFurnace: s.hasFurnace,
      bossDefeated: false,
      fg: {},
      bg: {},
      stats: stats,
    };

    const res = await saveToDatabase(payload, settings.activeSlot);
    setCloudSaving(false);

    if (res.success) {
      setCloudResult({ success: true, message: `Pomyślnie zsynchronizowano z chmurą (${res.savedAt})` });
      s.toast("Zapisano w chmurze! ☁️");
      setSlotSummaries(getSlotSummaries());
    } else {
      setCloudResult({ success: false, message: res.message || "Błąd zapisu w chmurze" });
    }
  };

  const handleExport = () => {
    const save = readSave(settings.activeSlot);
    if (!save) {
      alert("Brak zapisanego stanu gry w wybranym slocie!");
      return;
    }
    const json = JSON.stringify(save, null, 2);
    navigator.clipboard?.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleImport = () => {
    try {
      if (!importText.trim()) return;
      const parsed = JSON.parse(importText);
      if (typeof parsed.seed !== "string" || typeof parsed.hp !== "number") {
        setImportStatus("Niepoprawny format danych zapisu!");
        return;
      }
      writeSave(parsed, settings.activeSlot);
      setSlotSummaries(getSlotSummaries());
      setImportStatus("Zapis zaimportowany pomyślnie! ✔");
      setTimeout(() => {
        setImportStatus(null);
        setImportText("");
      }, 2500);
    } catch {
      setImportStatus("Błąd przetwarzania JSON!");
    }
  };

  const handleDeleteSlot = (slotNum: number) => {
    if (confirm(`Czy na pewno chcesz usunąć zapis w slocie ${slotNum}?`)) {
      clearSave(slotNum);
      setSlotSummaries(getSlotSummaries());
      sfx.break();
    }
  };

  const formatPlaytime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  };

  const keyLabels: Record<keyof KeyBindings, string> = {
    left: "Ruch w lewo (Left)",
    right: "Ruch w prawo (Right)",
    jump: "Skok (Jump)",
    down: "W dół / Zeskakiwanie (Down)",
    use: "Użycie / Atak / Kopanie (Action)",
    inventory: "Otwórz ekwipunek (Inventory)",
    heal: "Szybkie leczenie (Quick Heal)",
    pause: "Menu / Pauza (Pause)",
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-md transition-all">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border/80 px-4 py-3 bg-surface-2/60">
          <div className="flex items-center gap-2">
            <Sliders className="size-5 text-accent" />
            <h2 className="font-display text-base font-bold text-fg">Ustawienia gry</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="flex size-8 items-center justify-center rounded-full text-fg-muted hover:bg-surface hover:text-fg transition-colors"
          >
            <X className="size-4" />
          </button>
        </header>

        {/* Tab Navigation */}
        <nav aria-label="Kategorie ustawień" className="flex border-b border-border/60 bg-surface-2/30 px-3 py-1.5 gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("controls")}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === "controls"
                ? "bg-accent text-accent-fg shadow-sm"
                : "text-fg-muted hover:text-fg hover:bg-surface"
            }`}
          >
            <Gamepad2 className="size-3.5" />
            Sterowanie
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("audio")}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === "audio"
                ? "bg-accent text-accent-fg shadow-sm"
                : "text-fg-muted hover:text-fg hover:bg-surface"
            }`}
          >
            <Volume2 className="size-3.5" />
            Dźwięk & Muzyka
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("graphics")}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === "graphics"
                ? "bg-accent text-accent-fg shadow-sm"
                : "text-fg-muted hover:text-fg hover:bg-surface"
            }`}
          >
            <Eye className="size-3.5" />
            Grafika & Wydajność
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("stats")}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === "stats"
                ? "bg-accent text-accent-fg shadow-sm"
                : "text-fg-muted hover:text-fg hover:bg-surface"
            }`}
          >
            <BarChart3 className="size-3.5" />
            Statystyki
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("save")}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === "save"
                ? "bg-accent text-accent-fg shadow-sm"
                : "text-fg-muted hover:text-fg hover:bg-surface"
            }`}
          >
            <Save className="size-3.5" />
            Zapis & Sloty
          </button>
        </nav>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: STEROWANIE */}
          {activeTab === "controls" && (
            <div className="space-y-4">
              {/* Mobile Touch Section */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5 space-y-3">
                <div className="flex items-center gap-2 border-b border-border/50 pb-2">
                  <Smartphone className="size-4 text-accent" />
                  <span className="text-xs font-bold text-fg">Ekran Dotykowy (Smartfony & Tablety)</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-fg mb-1.5">
                    Styl sterowania dotykowego
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => settings.update({ controlStyle: "joystick" })}
                      className={`flex items-center justify-center gap-2 rounded-[var(--radius-md)] border p-2.5 text-xs font-medium transition-all ${
                        settings.controlStyle === "joystick"
                          ? "border-accent bg-accent/20 text-fg font-semibold shadow-inner"
                          : "border-border bg-surface text-fg-muted hover:text-fg"
                      }`}
                    >
                      <Gamepad2 className="size-4 text-accent" />
                      Joystick Analogowy
                    </button>

                    <button
                      type="button"
                      onClick={() => settings.update({ controlStyle: "dpad" })}
                      className={`flex items-center justify-center gap-2 rounded-[var(--radius-md)] border p-2.5 text-xs font-medium transition-all ${
                        settings.controlStyle === "dpad"
                          ? "border-accent bg-accent/20 text-fg font-semibold shadow-inner"
                          : "border-border bg-surface text-fg-muted hover:text-fg"
                      }`}
                    >
                      <Gamepad2 className="size-4 text-accent" />
                      Krzyżak (D-Pad)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-fg mb-1.5">
                    Rozmiar przycisków
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["small", "medium", "large"] as ControlSize[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => settings.update({ controlSize: size })}
                        className={`rounded-[var(--radius-md)] border py-1.5 text-xs font-medium capitalize transition-all ${
                          settings.controlSize === size
                            ? "border-accent bg-accent/20 text-fg font-semibold"
                            : "border-border bg-surface text-fg-muted hover:text-fg"
                        }`}
                      >
                        {size === "small" ? "Kompaktowy" : size === "medium" ? "Standardowy" : "Duży"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold text-fg">Przezroczystość przycisków</span>
                    <span className="font-mono text-xs text-accent">
                      {Math.round(settings.controlsOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="1.0"
                    step="0.05"
                    value={settings.controlsOpacity}
                    onChange={(e) => settings.update({ controlsOpacity: parseFloat(e.target.value) })}
                    className="w-full accent-accent cursor-pointer"
                  />
                </div>

                {/* Vibration Strength */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Vibrate className="size-3.5 text-accent" />
                      <label className="text-xs font-semibold text-fg">Wibracje (Haptyka)</label>
                    </div>
                    <button
                      type="button"
                      onClick={handleTestHaptic}
                      className="text-[11px] font-semibold text-accent hover:underline"
                    >
                      Testuj
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(["off", "light", "medium", "heavy"] as VibrationStrength[]).map((vib) => (
                      <button
                        key={vib}
                        type="button"
                        onClick={() => settings.update({ vibration: vib })}
                        className={`rounded-[var(--radius-md)] border py-1 text-xs font-medium capitalize transition-all ${
                          settings.vibration === vib
                            ? "border-accent bg-accent/20 text-fg font-semibold"
                            : "border-border bg-surface text-fg-muted hover:text-fg"
                        }`}
                      >
                        {vib === "off" ? "Brak" : vib === "light" ? "Lekkie" : vib === "medium" ? "Średnie" : "Mocne"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Portrait alert */}
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <p className="text-xs font-semibold text-fg">Ostrzeżenie o orientacji pionowej</p>
                    <p className="text-[11px] text-fg-muted">Komunikat o obrocie do trybu poziomego</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => settings.update({ showPortraitWarning: !settings.showPortraitWarning })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      settings.showPortraitWarning
                        ? "bg-accent text-accent-fg shadow"
                        : "bg-surface-2 text-fg-muted border border-border"
                    }`}
                  >
                    {settings.showPortraitWarning ? "Włączone" : "Wyłączone"}
                  </button>
                </div>
              </div>

              {/* Desktop Keybindings Section */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-border/50 pb-2">
                  <div className="flex items-center gap-2">
                    <Keyboard className="size-4 text-accent" />
                    <span className="text-xs font-bold text-fg">Klawiatura (Komputer PC)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => settings.resetKeybindings()}
                    className="text-[11px] font-semibold text-accent hover:underline"
                  >
                    Resetuj klawisze
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(keyLabels) as (keyof KeyBindings)[]).map((action) => {
                    const isRebinding = rebindAction === action;
                    const currentCode = settings.keybindings[action] || defaultKeybindings[action];
                    const displayKey = currentCode.replace(/^Key|^Digit/, "");

                    return (
                      <div
                        key={action}
                        className="flex items-center justify-between rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-xs"
                      >
                        <span className="text-fg-muted font-medium">{keyLabels[action]}</span>
                        <button
                          type="button"
                          onClick={() => setRebindAction(action)}
                          className={`min-w-[70px] rounded px-2.5 py-1 text-center font-mono text-xs font-bold transition-all ${
                            isRebinding
                              ? "bg-amber-500 text-black animate-pulse shadow-md"
                              : "border border-border/80 bg-surface-2 text-fg hover:border-accent hover:text-accent"
                          }`}
                        >
                          {isRebinding ? "Wciśnij klawisz..." : displayKey}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AUDIO */}
          {activeTab === "audio" && (
            <div className="space-y-4">
              {/* Mute All */}
              <div className="flex items-center justify-between rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5">
                <div className="flex items-center gap-2">
                  {settings.muted ? <VolumeX className="size-5 text-rose-400" /> : <Volume2 className="size-5 text-accent" />}
                  <div>
                    <p className="text-xs font-semibold text-fg">Wyciszenie całkowite</p>
                    <p className="text-[11px] text-fg-muted">Wyłącz cały dźwięk w grze</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => settings.update({ muted: !settings.muted })}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    settings.muted
                      ? "bg-rose-600 text-white"
                      : "bg-surface-2 text-fg-muted border border-border hover:text-fg"
                  }`}
                >
                  {settings.muted ? "Wyciszony" : "Włączony"}
                </button>
              </div>

              {/* Master Volume */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-semibold text-fg">Głośność główna (Master)</span>
                  <span className="font-mono text-xs text-accent">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  disabled={settings.muted}
                  value={settings.masterVolume}
                  onChange={(e) => settings.update({ masterVolume: parseFloat(e.target.value) })}
                  className="w-full accent-accent cursor-pointer disabled:opacity-40"
                />
              </div>

              {/* Background Music (BGM) */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-fg">Muzyka w tle (BGM)</p>
                    <p className="text-[11px] text-fg-muted">Dynamiczna ścieżka dźwiękowa (Dzień, Noc, Jaskinie, Walka)</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => settings.update({ musicEnabled: !settings.musicEnabled })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      settings.musicEnabled && !settings.muted
                        ? "bg-accent text-accent-fg shadow"
                        : "bg-surface-2 text-fg-muted border border-border"
                    }`}
                  >
                    {settings.musicEnabled && !settings.muted ? "Włączona" : "Wyłączona"}
                  </button>
                </div>
                {settings.musicEnabled && !settings.muted && (
                  <div className="pt-2">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[11px] text-fg-muted">Głośność muzyki</span>
                      <span className="font-mono text-xs text-accent">{Math.round(settings.musicVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={settings.musicVolume}
                      onChange={(e) => settings.update({ musicVolume: parseFloat(e.target.value) })}
                      className="w-full accent-accent cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* SFX Volume */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-fg">Efekty dźwiękowe (SFX)</p>
                    <p className="text-[11px] text-fg-muted">Dźwięki kopania, skoku, rzemiosła i uderzeń</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => settings.update({ sfxEnabled: !settings.sfxEnabled })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      settings.sfxEnabled && !settings.muted
                        ? "bg-accent text-accent-fg shadow"
                        : "bg-surface-2 text-fg-muted border border-border"
                    }`}
                  >
                    {settings.sfxEnabled && !settings.muted ? "Włączone" : "Wyłączone"}
                  </button>
                </div>
                {settings.sfxEnabled && !settings.muted && (
                  <div className="pt-2">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[11px] text-fg-muted">Głośność efektów</span>
                      <span className="font-mono text-xs text-accent">{Math.round(settings.sfxVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={settings.sfxVolume}
                      onChange={(e) => settings.update({ sfxVolume: parseFloat(e.target.value) })}
                      className="w-full accent-accent cursor-pointer"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <Button size="sm" variant="secondary" onClick={handleTestSound} className="gap-1.5 text-xs">
                  <Volume2 className="size-3.5" /> Przetestuj dźwięk
                </Button>
              </div>
            </div>
          )}

          {/* TAB 3: GRAPHICS & PERFORMANCE */}
          {activeTab === "graphics" && (
            <div className="space-y-4">
              {/* Performance Mode (Battery saver vs High) */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5">
                <label className="block text-xs font-semibold text-fg mb-2">
                  Tryb wydajności i grafiki
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => settings.update({ performanceMode: "high" })}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-[var(--radius-md)] border p-3 text-xs transition-all ${
                      settings.performanceMode === "high"
                        ? "border-accent bg-accent/20 text-fg font-semibold shadow-inner"
                        : "border-border bg-surface text-fg-muted hover:text-fg"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Zap className="size-4 text-amber-400" />
                      <span className="font-bold">Wysoka jakość</span>
                    </div>
                    <span className="text-[10px] text-fg-muted text-center">
                      Pełne efekty cząsteczkowe, płynne oświetlenie
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => settings.update({ performanceMode: "low" })}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-[var(--radius-md)] border p-3 text-xs transition-all ${
                      settings.performanceMode === "low"
                        ? "border-accent bg-accent/20 text-fg font-semibold shadow-inner"
                        : "border-border bg-surface text-fg-muted hover:text-fg"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <BatteryCharging className="size-4 text-emerald-400" />
                      <span className="font-bold">Oszczędzanie baterii</span>
                    </div>
                    <span className="text-[10px] text-fg-muted text-center">
                      Zoptymalizowany dla telefonów i dłuższego czasu pracy
                    </span>
                  </button>
                </div>
              </div>

              {/* Screen Shake */}
              <div className="flex items-center justify-between rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5">
                <div>
                  <p className="text-xs font-semibold text-fg">Wstrząsy kamery (Screen Shake)</p>
                  <p className="text-[11px] text-fg-muted">Drżenie ekranu podczas kopania i walki</p>
                </div>
                <button
                  type="button"
                  onClick={() => settings.update({ screenShake: !settings.screenShake })}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    settings.screenShake
                      ? "bg-accent text-accent-fg shadow"
                      : "bg-surface-2 text-fg-muted border border-border"
                  }`}
                >
                  {settings.screenShake ? "Włączone" : "Wyłączone"}
                </button>
              </div>

              {/* Show Coordinates */}
              <div className="flex items-center justify-between rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5">
                <div>
                  <p className="text-xs font-semibold text-fg">Pokaż współrzędne w HUD</p>
                  <p className="text-[11px] text-fg-muted">Wyświetla aktualną głębokość i pozycję</p>
                </div>
                <button
                  type="button"
                  onClick={() => settings.update({ showCoordinates: !settings.showCoordinates })}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    settings.showCoordinates
                      ? "bg-accent text-accent-fg shadow"
                      : "bg-surface-2 text-fg-muted border border-border"
                  }`}
                >
                  {settings.showCoordinates ? "Włączone" : "Wyłączone"}
                </button>
              </div>

              {/* Gesture Zoom Hint */}
              <div className="rounded-[var(--radius-lg)] border border-accent/30 bg-accent/10 p-3.5 text-xs text-fg-muted">
                <p className="font-semibold text-accent mb-1">🔍 Gest Pinch-to-Zoom</p>
                <p className="leading-relaxed">
                  Możesz w każdej chwili przybliżać lub oddalać widok świata bezpośrednio na ekranie za pomocą gestu rozsuwania dwóch palców (Pinch-to-zoom) lub kółkiem myszy na komputerze.
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: STATS */}
          {activeTab === "stats" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Wydobyte bloki</span>
                  <p className="font-mono text-lg font-bold text-fg mt-0.5">⛏️ {stats.blocksMined}</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Pokonani wrogowie</span>
                  <p className="font-mono text-lg font-bold text-fg mt-0.5">⚔️ {stats.enemiesKilled}</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Pokonane bossy</span>
                  <p className="font-mono text-lg font-bold text-accent mt-0.5">👁️ {stats.bossesDefeated}</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Wytworzone przedmioty</span>
                  <p className="font-mono text-lg font-bold text-fg mt-0.5">🔨 {stats.itemsCrafted}</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Przebyty dystans</span>
                  <p className="font-mono text-lg font-bold text-fg mt-0.5">🏃 {Math.round(stats.distanceTraveled)} m</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Liczba skoków</span>
                  <p className="font-mono text-lg font-bold text-fg mt-0.5">🦘 {stats.jumpsCount}</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Użyte mikstury / jedzenie</span>
                  <p className="font-mono text-lg font-bold text-fg mt-0.5">🧪 {stats.potionsUsed}</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Zebrane przedmioty</span>
                  <p className="font-mono text-lg font-bold text-fg mt-0.5">🎒 {stats.itemsCollected}</p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3">
                  <span className="text-[11px] text-fg-muted">Śmierci gracza</span>
                  <p className="font-mono text-lg font-bold text-rose-400 mt-0.5">💀 {stats.deathsCount}</p>
                </div>
              </div>

              {/* Playtime */}
              <div className="flex items-center justify-between rounded-[var(--radius-lg)] border border-accent/40 bg-accent/10 p-3.5">
                <div>
                  <span className="text-xs font-semibold text-fg">Łączny czas gry</span>
                  <p className="text-[11px] text-fg-muted">Czas spędzony w świecie TeraFaza</p>
                </div>
                <span className="font-mono text-base font-bold text-accent">
                  ⏳ {formatPlaytime(stats.playtimeSeconds)}
                </span>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (confirm("Czy na pewno chcesz zresetować statystyki?")) {
                      stats.resetStats();
                    }
                  }}
                  className="text-xs text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="size-3.5 mr-1" /> Zresetuj statystyki
                </Button>
              </div>
            </div>
          )}

          {/* TAB 5: SAVE & SLOTS */}
          {activeTab === "save" && (
            <div className="space-y-4">
              {/* Save Slots Manager */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-border/50 pb-2">
                  <span className="text-xs font-bold text-fg">Sloty Zapisu Gry (Save Slots)</span>
                  <span className="text-[11px] text-accent font-semibold">Aktywny: Slot {settings.activeSlot}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[1, 2, 3].map((slotNum) => {
                    const sum = slotSummaries.find((s) => s.slot === slotNum);
                    const isActive = settings.activeSlot === slotNum;
                    const exists = sum?.exists;

                    return (
                      <div
                        key={slotNum}
                        onClick={() => settings.update({ activeSlot: slotNum })}
                        className={`cursor-pointer rounded-[var(--radius-md)] border p-3 text-xs transition-all ${
                          isActive
                            ? "border-accent bg-accent/15 shadow-sm"
                            : "border-border bg-surface hover:border-border/80"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`font-bold ${isActive ? "text-accent" : "text-fg"}`}>
                            Slot {slotNum}
                          </span>
                          {exists ? (
                            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono">
                              Zapisany
                            </span>
                          ) : (
                            <span className="text-[10px] bg-surface-2 text-fg-subtle px-1.5 py-0.5 rounded">
                              Pusty
                            </span>
                          )}
                        </div>

                        {exists ? (
                          <div className="space-y-0.5 text-[11px] text-fg-muted font-mono">
                            <div>HP: {sum.hp}/{sum.maxHp}</div>
                            <div>Seed: {sum.seed?.substring(0, 8)}...</div>
                            {sum.bossDefeated && <div className="text-amber-400">👑 Boss pokonany</div>}
                          </div>
                        ) : (
                          <p className="text-[11px] text-fg-subtle italic">Brak danych</p>
                        )}

                        <div className="flex items-center justify-between mt-2 pt-1 border-t border-border/40">
                          <span className="text-[10px] text-fg-subtle">
                            {isActive ? "✓ Wybrany" : "Kliknij aby wybrać"}
                          </span>
                          {exists && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSlot(slotNum);
                              }}
                              className="text-rose-400 hover:text-rose-300 p-1"
                              title="Usuń zapis"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Manual Cloud Save Button */}
              <div className="rounded-[var(--radius-lg)] border border-accent/40 bg-accent/10 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cloud className="size-4 text-accent" />
                    <div>
                      <p className="text-xs font-bold text-fg">Zapis w Chmurze (Cloud Save)</p>
                      <p className="text-[11px] text-fg-muted">
                        Zsynchronizuj obecny postęp z serwerem bazy danych
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={cloudSaving}
                    onClick={handleManualCloudSave}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    {cloudSaving ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" /> Zapisywanie...
                      </>
                    ) : (
                      <>
                        <Cloud className="size-3.5" /> Zapisz teraz w chmurze
                      </>
                    )}
                  </Button>
                </div>
                {cloudResult && (
                  <p
                    className={`text-xs font-semibold ${
                      cloudResult.success ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {cloudResult.message}
                  </p>
                )}
              </div>

              {/* Backup & Export */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5">
                <p className="text-xs font-semibold text-fg mb-1">Eksport stanu gry (JSON)</p>
                <p className="text-[11px] text-fg-muted mb-3">
                  Skopiuj swój świat ze Slotu {settings.activeSlot} do schowka.
                </p>
                <Button size="sm" variant="secondary" onClick={handleExport} className="w-full gap-2 text-xs">
                  {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                  {copied ? "Skopiowano stan gry do schowka!" : "Kopiuj zapis gry (JSON)"}
                </Button>
              </div>

              {/* Import State */}
              <div className="rounded-[var(--radius-lg)] border border-border bg-surface-2/40 p-3.5">
                <p className="text-xs font-semibold text-fg mb-1">Import stanu gry</p>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Wklej tutaj dane zapisu w formacie JSON..."
                  className="w-full h-16 rounded-[var(--radius-md)] border border-border bg-bg p-2 text-xs font-mono text-fg placeholder:text-fg-subtle resize-none mb-2"
                />
                {importStatus && (
                  <p className="text-xs font-semibold text-accent mb-2">{importStatus}</p>
                )}
                <Button size="sm" onClick={handleImport} className="w-full gap-2 text-xs">
                  <Upload className="size-3.5" /> Zaimportuj do Slotu {settings.activeSlot}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="border-t border-border/80 px-4 py-3 bg-surface-2/40 flex items-center justify-between">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              if (confirm("Czy na pewno chcesz przywrócić domyślne ustawienia?")) {
                settings.reset();
              }
            }}
            className="gap-1 text-xs text-fg-subtle hover:text-fg"
          >
            <RotateCcw className="size-3.5" /> Domyślne
          </Button>

          <Button size="sm" onClick={onClose} className="px-6 text-xs font-semibold">
            Gotowe
          </Button>
        </footer>
      </div>
    </div>
  );
}
