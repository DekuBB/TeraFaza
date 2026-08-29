import { useRef, useState, type PointerEvent, type TouchEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Layers,
  Pickaxe,
  Zap,
} from "lucide-react";
import { countItem, useGame } from "@/game/store";
import { sfx } from "@/game/audio";
import { haptic } from "@/game/telegram";
import { useSettings } from "@/game/settings";

interface JoystickState {
  active: boolean;
  startX: number;
  startY: number;
  curX: number;
  curY: number;
}

export function TouchControls() {
  const hp = useGame((s) => s.hp);
  const maxHp = useGame((s) => s.maxHp);
  const potionCount = countItem("potion");
  const mushroomCount = countItem("mushroom");

  const controlStyle = useSettings((s) => s.controlStyle);
  const controlSize = useSettings((s) => s.controlSize);
  const controlsOpacity = useSettings((s) => s.controlsOpacity);

  // Joystick state
  const joystickRef = useRef<HTMLDivElement>(null);
  const [joy, setJoy] = useState<JoystickState>({
    active: false,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
  });

  const joyRadius = controlSize === "small" ? 44 : controlSize === "large" ? 64 : 54;
  const knobRadius = controlSize === "small" ? 22 : controlSize === "large" ? 30 : 26;

  // Handle Joystick Touch
  const handleJoyStart = (e: TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    const touch = e.targetTouches[0];
    if (!touch || !joystickRef.current) return;
    const rect = joystickRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    setJoy({
      active: true,
      startX: cx,
      startY: cy,
      curX: touch.clientX,
      curY: touch.clientY,
    });
    haptic("light");
    updateJoyPosition(touch.clientX, touch.clientY, cx, cy);
  };

  const handleJoyMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!joy.active) return;
    e.preventDefault();
    const touch = e.targetTouches[0];
    if (!touch) return;
    updateJoyPosition(touch.clientX, touch.clientY, joy.startX, joy.startY);
  };

  const handleJoyEnd = (e: TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    setJoy((prev) => ({ ...prev, active: false, curX: prev.startX, curY: prev.startY }));
    useGame.getState().setAnalogTouch(0, 0);
  };

  const updateJoyPosition = (clientX: number, clientY: number, cx: number, cy: number) => {
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, joyRadius);
    const angle = Math.atan2(dy, dx);

    const stickX = Math.cos(angle) * clampedDist;
    const stickY = Math.sin(angle) * clampedDist;

    setJoy((prev) => ({
      ...prev,
      curX: cx + stickX,
      curY: cy + stickY,
    }));

    const normX = clampedDist > 8 ? stickX / joyRadius : 0;
    const normY = clampedDist > 8 ? stickY / joyRadius : 0;
    useGame.getState().setAnalogTouch(normX, normY);
  };

  // Quick Heal Action
  const handleQuickHeal = (e: PointerEvent | React.MouseEvent) => {
    e.preventDefault();
    if (hp >= maxHp) {
      useGame.getState().toast("Masz pełne zdrowie!");
      return;
    }
    if (potionCount > 0) {
      const hotbar = useGame.getState().hotbar;
      const bag = useGame.getState().bag;
      let consumed = false;
      for (const slot of [...hotbar, ...bag]) {
        if (slot.id === "potion" && slot.count > 0) {
          slot.count--;
          if (slot.count <= 0) slot.id = null;
          consumed = true;
          break;
        }
      }
      if (consumed) {
        sfx.potion();
        haptic("medium");
        useGame.getState().patch({
          hp: Math.min(maxHp, hp + 60),
          hotbar: [...hotbar],
          bag: [...bag],
        });
        useGame.getState().toast("Wypito miksturę leczniczą (+60 PZ)!");
      }
    } else if (mushroomCount > 0) {
      const hotbar = useGame.getState().hotbar;
      const bag = useGame.getState().bag;
      let consumed = false;
      for (const slot of [...hotbar, ...bag]) {
        if (slot.id === "mushroom" && slot.count > 0) {
          slot.count--;
          if (slot.count <= 0) slot.id = null;
          consumed = true;
          break;
        }
      }
      if (consumed) {
        sfx.potion();
        haptic("medium");
        useGame.getState().patch({
          hp: Math.min(maxHp, hp + 18),
          hotbar: [...hotbar],
          bag: [...bag],
        });
        useGame.getState().toast("Zjedzono grzyb (+18 PZ)!");
      }
    } else {
      useGame.getState().toast("Brak mikstur lub grzybów w ekwipunku");
    }
  };

  // D-Pad Button Helper
  const dpadBtn = (k: "left" | "right" | "jump" | "down", label: string, icon: React.ReactNode) => {
    return (
      <button
        type="button"
        aria-label={label}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          useGame.getState().setTouch(k, true);
          haptic("light");
        }}
        onPointerUp={() => useGame.getState().setTouch(k, false)}
        onPointerCancel={() => useGame.getState().setTouch(k, false)}
        className="flex size-13 items-center justify-center rounded-2xl border border-white/20 bg-surface/90 text-fg shadow-lg active:scale-95 active:bg-accent active:text-accent-fg transition-transform"
      >
        {icon}
      </button>
    );
  };

  // Button sizes based on settings
  const actionBtnSize =
    controlSize === "small" ? "size-12 text-xs" : controlSize === "large" ? "size-16 text-sm" : "size-14 text-xs";

  return (
    <div
      style={{ opacity: controlsOpacity }}
      className="pointer-events-none absolute inset-0 z-20 select-none touch-none transition-opacity duration-200"
    >
      {/* LEFT SIDE: Joystick or D-Pad */}
      <div className="pointer-events-auto absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 sm:left-6 flex items-end">
        {controlStyle === "joystick" ? (
          /* Virtual Analog Joystick */
          <div
            ref={joystickRef}
            onTouchStart={handleJoyStart}
            onTouchMove={handleJoyMove}
            onTouchEnd={handleJoyEnd}
            onTouchCancel={handleJoyEnd}
            style={{
              width: joyRadius * 2,
              height: joyRadius * 2,
            }}
            className="relative flex items-center justify-center rounded-full border-2 border-accent/40 bg-surface-2/70 shadow-2xl backdrop-blur-md transition-colors"
          >
            {/* Center crosshair / guide marks */}
            <div className="absolute size-2 rounded-full bg-accent/40" />
            <div className="absolute top-1 text-[10px] font-bold text-accent/60 tracking-widest">▲</div>
            <div className="absolute bottom-1 text-[10px] font-bold text-accent/60 tracking-widest">▼</div>
            <div className="absolute left-1 text-[10px] font-bold text-accent/60 tracking-widest">◀</div>
            <div className="absolute right-1 text-[10px] font-bold text-accent/60 tracking-widest">▶</div>

            {/* Draggable Analog Thumb Knob */}
            <div
              style={{
                width: knobRadius * 2,
                height: knobRadius * 2,
                transform: joy.active
                  ? `translate(${joy.curX - joy.startX}px, ${joy.curY - joy.startY}px)`
                  : "translate(0px, 0px)",
                transition: joy.active ? "none" : "transform 0.15s ease-out",
              }}
              className={`flex items-center justify-center rounded-full border-2 shadow-xl ${
                joy.active
                  ? "border-accent bg-accent text-accent-fg scale-105"
                  : "border-white/40 bg-surface text-fg"
              }`}
            >
              <Zap className="size-4 opacity-80" />
            </div>
          </div>
        ) : (
          /* Classic D-Pad Cross */
          <div className="flex flex-col items-center gap-1.5 p-1 bg-surface-2/40 rounded-3xl border border-white/10 backdrop-blur-sm shadow-xl">
            {dpadBtn("jump", "Góra / Skok", <ArrowUp className="size-6" />)}
            <div className="flex gap-2">
              {dpadBtn("left", "W lewo", <ArrowLeft className="size-6" />)}
              {dpadBtn("down", "W dół / Przeniknij", <ArrowDown className="size-6" />)}
              {dpadBtn("right", "W prawo", <ArrowRight className="size-6" />)}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Action Diamond Buttons (A, B, X, Y) */}
      <div className="pointer-events-auto absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 sm:right-6">
        <div className="relative flex size-44 sm:size-48 items-center justify-center">
          {/* Y Button (Top): Inventory / Crafting */}
          <button
            type="button"
            aria-label="Y - Ekwipunek i Rzemiosło"
            onPointerDown={(e) => {
              e.preventDefault();
              haptic("light");
              useGame.getState().setPhase("inventory");
            }}
            className={`absolute top-0 flex ${actionBtnSize} flex-col items-center justify-center rounded-full border-2 border-amber-500/70 bg-amber-950/85 text-amber-200 shadow-xl backdrop-blur-md active:bg-amber-500 active:text-black active:scale-95 transition-all`}
          >
            <span className="font-mono text-xs font-black leading-none">Y</span>
            <Layers className="size-3.5 mt-0.5" />
          </button>

          {/* X Button (Left): Quick Heal */}
          <button
            type="button"
            aria-label="X - Szybkie Leczenie"
            onPointerDown={(e) => {
              e.preventDefault();
              handleQuickHeal(e);
            }}
            className={`absolute left-0 flex ${actionBtnSize} flex-col items-center justify-center rounded-full border-2 border-emerald-500/70 bg-emerald-950/85 text-emerald-200 shadow-xl backdrop-blur-md active:bg-emerald-500 active:text-black active:scale-95 transition-all`}
          >
            <div className="flex items-center gap-0.5">
              <span className="font-mono text-xs font-black leading-none">X</span>
              {(potionCount > 0 || mushroomCount > 0) && (
                <span className="size-1.5 rounded-full bg-emerald-400 animate-ping" />
              )}
            </div>
            <Heart className="size-3.5 mt-0.5 text-emerald-300" />
          </button>

          {/* B Button (Right): Mine / Attack / Use */}
          <button
            type="button"
            aria-label="B - Kopanie / Atak / Użycie"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              useGame.getState().setTouch("use", true);
              haptic("medium");
            }}
            onPointerUp={() => useGame.getState().setTouch("use", false)}
            onPointerCancel={() => useGame.getState().setTouch("use", false)}
            className={`absolute right-0 flex ${actionBtnSize} flex-col items-center justify-center rounded-full border-2 border-rose-500/70 bg-rose-950/85 text-rose-200 shadow-xl backdrop-blur-md active:bg-rose-500 active:text-white active:scale-95 transition-all`}
          >
            <span className="font-mono text-xs font-black leading-none">B</span>
            <Pickaxe className="size-3.5 mt-0.5 text-rose-300" />
          </button>

          {/* A Button (Bottom): Jump */}
          <button
            type="button"
            aria-label="A - Skok"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              useGame.getState().setTouch("jump", true);
              haptic("light");
            }}
            onPointerUp={() => useGame.getState().setTouch("jump", false)}
            onPointerCancel={() => useGame.getState().setTouch("jump", false)}
            className={`absolute bottom-0 flex ${actionBtnSize} flex-col items-center justify-center rounded-full border-2 border-sky-400/80 bg-sky-950/90 text-sky-200 shadow-xl backdrop-blur-md active:bg-sky-400 active:text-black active:scale-95 transition-all`}
          >
            <span className="font-mono text-xs font-black leading-none">A</span>
            <ArrowUp className="size-3.5 mt-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
