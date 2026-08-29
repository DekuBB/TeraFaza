import * as Phaser from "phaser";
import { WorldScene } from "./scenes/world-scene";
import type { SaveData } from "./save";

export interface GameBoot {
  seed: string;
  save: SaveData | null;
}

export function createTeraFazaGame(parent: HTMLElement, boot: GameBoot): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || 800,
    height: parent.clientHeight || 450,
    backgroundColor: "#0b1018",
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: { antialias: false, pixelArt: true },
    input: { activePointers: 3 },
    audio: { noAudio: false },
    scene: [WorldScene],
  });
  game.registry.set("boot", boot);
  return game;
}
