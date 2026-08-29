import { useEffect, useState, useRef } from "react";
import { useGame, type Phase } from "@/game/store";
import { Compass } from "lucide-react";

export function ScreenFade() {
  const phase = useGame((s) => s.phase);
  const depthLabel = useGame((s) => s.depthLabel);

  const [fading, setFading] = useState(false);
  const [zoneBanner, setZoneBanner] = useState<string | null>(null);
  const prevPhase = useRef<Phase>(phase);
  const prevDepth = useRef<string>(depthLabel);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Transition on Phase Changes
  useEffect(() => {
    if (prevPhase.current !== phase) {
      prevPhase.current = phase;
      setFading(true);
      const timer = setTimeout(() => {
        setFading(false);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  // Transition and Banner on Zone / Depth Changes
  useEffect(() => {
    if (prevDepth.current !== depthLabel && phase === "playing") {
      prevDepth.current = depthLabel;

      // Trigger subtle atmospheric black fade
      setFading(true);
      const fadeTimeout = setTimeout(() => {
        setFading(false);
      }, 300);

      // Display sleek zone announcement banner
      let subtitle = "Bezpieczna kraina";
      if (depthLabel === "Pod ziemią") subtitle = "Warstwa gliny i korzeni";
      else if (depthLabel === "Jaskinia") subtitle = "Mroczne głębiny i cenne rudy";
      else if (depthLabel === "Piekło") subtitle = "Śmiertelne płomienie i niebezpieczeństwa";

      setZoneBanner(`${depthLabel.toUpperCase()} — ${subtitle}`);
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
      bannerTimer.current = setTimeout(() => {
        setZoneBanner(null);
      }, 3000);

      return () => {
        clearTimeout(fadeTimeout);
        if (bannerTimer.current) clearTimeout(bannerTimer.current);
      };
    }
  }, [depthLabel, phase]);

  return (
    <>
      {/* Smooth Black Fade Transition Overlay */}
      <div
        className={`pointer-events-none fixed inset-0 z-50 bg-black transition-opacity duration-300 ease-in-out ${
          fading ? "opacity-90" : "opacity-0"
        }`}
        aria-hidden="true"
      />

      {/* Zone Announcement Banner */}
      {zoneBanner && phase === "playing" && (
        <div className="pointer-events-none fixed top-16 sm:top-20 left-1/2 z-40 -translate-x-1/2 flex items-center gap-2 rounded-full border border-accent/60 bg-surface/95 px-5 py-2 text-xs sm:text-sm font-semibold text-fg shadow-2xl backdrop-blur-md animate-fade-in transition-all">
          <Compass className="size-4 text-accent animate-spin-slow" />
          <span className="tracking-wide text-fg">{zoneBanner}</span>
        </div>
      )}
    </>
  );
}
