import type { PointerEvent, ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Pickaxe } from "lucide-react";
import { useGame } from "@/game/store";

function Pad({
  label,
  icon,
  k,
}: {
  label: string;
  icon: ReactNode;
  k: "left" | "right" | "jump" | "down" | "use";
}) {
  const bind = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      useGame.getState().setTouch(k, true);
    },
    onPointerUp: () => useGame.getState().setTouch(k, false),
    onPointerCancel: () => useGame.getState().setTouch(k, false),
  };
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-14 items-center justify-center rounded-full border border-border bg-surface/80 text-fg backdrop-blur-sm active:bg-accent active:text-accent-fg sm:size-16"
      {...bind}
    >
      {icon}
    </button>
  );
}

export function TouchControls() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 sm:hidden">
      <div className="pointer-events-auto absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 flex items-end gap-2">
        <Pad label="Lewo" k="left" icon={<ChevronLeft className="size-7" />} />
        <Pad label="Prawo" k="right" icon={<ChevronRight className="size-7" />} />
        <Pad label="Dół" k="down" icon={<ArrowDown className="size-6" />} />
      </div>
      <div className="pointer-events-auto absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 flex items-end gap-2">
        <Pad label="Użyj" k="use" icon={<Pickaxe className="size-6" />} />
        <Pad label="Skok" k="jump" icon={<ArrowUp className="size-7" />} />
      </div>
    </div>
  );
}
