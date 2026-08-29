import { useEffect, useState } from "react";
import { RotateCw, Smartphone, X } from "lucide-react";
import { useSettings } from "@/game/settings";

export function OrientationWarning() {
  const showWarning = useSettings((s) => s.showPortraitWarning);
  const [isPortrait, setIsPortrait] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      if (typeof window === "undefined") return;
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 900;
      setIsPortrait(portrait);
    };

    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  if (!showWarning || !isPortrait || dismissed) {
    return null;
  }

  return (
    <aside
      aria-label="Ostrzeżenie o orientacji ekranu"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md transition-opacity duration-300 pointer-events-auto"
    >
      <div className="flex max-w-sm flex-col items-center text-center rounded-[var(--radius-xl)] border border-accent/40 bg-surface/95 p-6 shadow-2xl">
        <div className="relative mb-4 flex size-20 items-center justify-center rounded-full bg-accent/15 text-accent border border-accent/30">
          <Smartphone className="size-10 transition-transform duration-700 animate-pulse rotate-90" />
          <RotateCw className="absolute -top-1 -right-1 size-6 animate-spin text-accent" style={{ animationDuration: "4s" }} />
        </div>

        <h3 className="font-display text-lg font-bold text-fg mb-2">
          Zalecana orientacja pozioma
        </h3>
        <p className="text-xs text-fg-muted mb-6 leading-relaxed">
          Terafaza jest zoptymalizowana do gry w układzie panoramicznym (Landscape). Obróć telefon poziomo, aby uzyskać pełną widoczność świata i wygodne sterowanie dotykowe.
        </p>

        <div className="flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="w-full rounded-[var(--radius-md)] bg-accent px-4 py-2.5 text-xs font-semibold text-accent-fg shadow transition-all hover:bg-accent/90 active:scale-95"
          >
            Kontynuuj w orientacji pionowej
          </button>
          
          <button
            type="button"
            onClick={() => {
              useSettings.getState().update({ showPortraitWarning: false });
              setDismissed(true);
            }}
            className="flex items-center justify-center gap-1 text-[11px] text-fg-subtle hover:text-fg transition-colors py-1"
          >
            <X className="size-3" /> Nie pokazuj tego komunikatu ponownie
          </button>
        </div>
      </div>
    </aside>
  );
}
