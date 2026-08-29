import { useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { Hud } from "@/components/overlays/hud";
import { InventoryPanel } from "@/components/overlays/inventory";
import { PauseMenu } from "@/components/overlays/pause-menu";
import { TelegramSetup } from "@/components/overlays/telegram-setup";
import { TitleScreen } from "@/components/overlays/title-screen";
import { TouchControls } from "@/components/overlays/touch-controls";
import { HowTo } from "@/components/overlays/how-to";
import { WinDeath } from "@/components/overlays/win-death";
import { unlockAudio } from "@/game/audio";
import { randomSeed } from "@/game/rng";
import { readSave } from "@/game/save";
import { initTelegram, isTelegram } from "@/game/telegram";
import { useGame } from "@/game/store";

export function GameShell() {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const phase = useGame((s) => s.phase);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const tg = initTelegram();
    useGame.getState().patch({ isTelegram: Boolean(tg) || isTelegram() });
    setReady(true);
  }, []);

  useEffect(() => {
    if (phase !== "playing" && phase !== "paused" && phase !== "inventory") return;
    const el = hostRef.current;
    if (!el || gameRef.current) return;
    let cancelled = false;
    void (async () => {
      const { createTeraFazaGame } = await import("@/game/create-game");
      if (cancelled || !hostRef.current) return;
      const save = readSave();
      const seed = useGame.getState().seed;
      const bootSave = save && save.seed === seed ? save : null;
      gameRef.current = createTeraFazaGame(hostRef.current, { seed, save: bootSave });
    })();
    return () => {
      cancelled = true;
    };
  }, [phase]);

  useEffect(() => {
    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  const playing = phase === "playing" || phase === "paused" || phase === "inventory";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-bg text-fg touch-none">
      <div
        ref={hostRef}
        id="game-root"
        className="absolute inset-0"
        style={{
          height: "var(--tg-viewport-stable-height, 100dvh)",
          touchAction: "none",
        }}
      />
      {playing && <Hud />}
      {playing && phase === "playing" && <TouchControls />}
      {phase === "inventory" && <InventoryPanel />}
      {phase === "paused" && (
        <PauseMenu
          onMenu={() => {
            gameRef.current?.destroy(true);
            gameRef.current = null;
            useGame.getState().setPhase("title");
          }}
        />
      )}
      {phase === "telegram" && <TelegramSetup />}
      {phase === "howto" && <HowTo />}
      {(phase === "win" || phase === "dead") && (
        <WinDeath
          win={phase === "win"}
          onMenu={() => {
            gameRef.current?.destroy(true);
            gameRef.current = null;
            useGame.getState().setPhase("title");
          }}
        />
      )}
      {(phase === "title" || !ready) && (
        <TitleScreen
          onNew={() => {
            unlockAudio();
            const seed = useGame.getState().seed || randomSeed();
            useGame.getState().resetForNew(seed);
          }}
          onContinue={() => {
            unlockAudio();
            const save = readSave();
            if (!save) {
              useGame.getState().resetForNew(useGame.getState().seed || randomSeed());
              return;
            }
            useGame.getState().loadHud({
              seed: save.seed,
              hp: save.hp,
              maxHp: save.maxHp,
              selected: save.selected,
              hotbar: save.hotbar,
              bag: save.bag,
              time: save.time,
              hasWorkbench: save.hasWorkbench,
              hasFurnace: save.hasFurnace,
            });
          }}
        />
      )}
    </div>
  );
}
