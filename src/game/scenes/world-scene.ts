import * as Phaser from "phaser";
import { sfx, bgm } from "../audio";
import type { GameBoot } from "../create-game";
import { Input } from "../input";
import { ITEMS, TILE_DROP, type ItemId } from "../items";
import { addItem, consumeSelected, countItem, selectedItem, useGame } from "../store";
import { buildSave, saveToDatabase, writeSave, type SaveData } from "../save";
import { haptic } from "../telegram";
import { useSettings } from "../settings";
import { useStats } from "../stats";
import {
  TILE_HARDNESS,
  TILE_SIZE as T,
  Tile,
  WORLD_H,
  WORLD_W,
  idx,
  inBounds,
  isPlatform,
  isSolid,
} from "../tiles";
import { applyDiff, generateWorld, type WorldData } from "../worldgen";

interface Actor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  facing: number;
  grounded: boolean;
  sprite: Phaser.GameObjects.Sprite;
  kind: "slime" | "zombie" | "boss";
  cd: number;
  hurt: number;
  maxHp: number;
}

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  id: ItemId;
  count: number;
  sprite: Phaser.GameObjects.Image;
  life: number;
}

const PW = 14;
const PH = 28;
const DAY_LEN = 180;
const PLAYER_DISP_W = 24;
const PLAYER_DISP_H = 34;
const PLAYER_BASE_SCALE_X = PLAYER_DISP_W / 128;
const PLAYER_BASE_SCALE_Y = PLAYER_DISP_H / 128;

export class WorldScene extends Phaser.Scene {
  private world!: WorldData;
  private fg!: Uint8Array;
  private bg!: Uint8Array;
  private fgLayer!: Phaser.Tilemaps.TilemapLayer;
  private bgLayer!: Phaser.Tilemaps.TilemapLayer;
  private player!: Phaser.GameObjects.Sprite;
  private px = 0;
  private py = 0;
  private vx = 0;
  private vy = 0;
  private facing = 1;
  private grounded = false;
  private coyote = 0;
  private jumpBuf = 0;
  private jumpHeld = false;
  private dropPlat = 0;
  private iFrames = 0;
  private mineT = 0;
  private swingT = 0;
  private controls = new Input();
  private enemies: Actor[] = [];
  private drops: Drop[] = [];
  private spawnT = 0;
  private timeOfDay = 0.18;
  private hitstop = 0;
  private saveAcc = 0;
  private dbSaveAcc = 0;
  private playtimeAcc = 0;
  private nightWas = false;
  private boss: Actor | null = null;
  private bossDefeated = false;
  private skyDay!: Phaser.GameObjects.Image;
  private skyNight!: Phaser.GameObjects.Image;
  private mountains!: Phaser.GameObjects.TileSprite;
  private nightVeil!: Phaser.GameObjects.Rectangle;
  private highlight!: Phaser.GameObjects.Rectangle;
  private slash!: Phaser.GameObjects.Arc;
  private torchGroup!: Phaser.GameObjects.Group;
  private torches = new Set<string>();
  private origFg!: Uint8Array;
  private origBg!: Uint8Array;
  private detachInput: (() => void) | null = null;
  private mushSet = new Set<string>();
  private userCustomZoom: number | null = null;

  constructor() {
    super({ key: "world" });
  }

  init() {
    this.enemies = [];
    this.drops = [];
    this.torches = new Set();
    this.mushSet = new Set();
    this.boss = null;
    this.hitstop = 0;
    this.mineT = 0;
    this.swingT = 0;
    this.iFrames = 0;
    this.spawnT = 0;
    this.saveAcc = 0;
    this.dbSaveAcc = 0;
    this.playtimeAcc = 0;
  }

  preload() {
    this.load.image("tiles", "/game/tiles.png");
    this.load.image("sky-day", "/game/sky-day.jpg");
    this.load.image("sky-night", "/game/sky-night.jpg");
    this.load.image("mountains", "/game/mountains.png");
    this.load.spritesheet("player-idle", "/game/player-idle.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("player-walk", "/game/player-walk.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("player-jump", "/game/player-jump.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("slime", "/game/slime.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("zombie", "/game/zombie.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("boss", "/game/boss.png", { frameWidth: 256, frameHeight: 256 });
    this.load.spritesheet("items", "/game/items.png", { frameWidth: 96, frameHeight: 96 });
    this.load.spritesheet("impact", "/game/impact.png", { frameWidth: 64, frameHeight: 64 });
  }

  create() {
    const boot = this.game.registry.get("boot") as GameBoot;
    this.world = generateWorld(boot.seed);
    this.fg = this.world.fg.slice();
    this.bg = this.world.bg.slice();
    this.origFg = this.world.fg;
    this.origBg = this.world.bg;
    if (boot.save) {
      applyDiff(this.fg, boot.save.fg);
      applyDiff(this.bg, boot.save.bg);
      this.bossDefeated = boot.save.bossDefeated;
      this.timeOfDay = boot.save.time;
      if (boot.save.stats) {
        useStats.getState().loadStatsData(boot.save.stats);
      }
    }

    this.anims.create({ key: "p-idle", frames: this.anims.generateFrameNumbers("player-idle", { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    this.anims.create({ key: "p-walk", frames: this.anims.generateFrameNumbers("player-walk", { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
    this.anims.create({ key: "p-jump", frames: this.anims.generateFrameNumbers("player-jump", { start: 0, end: 3 }), frameRate: 8, repeat: 0 });
    this.anims.create({ key: "slime", frames: this.anims.generateFrameNumbers("slime", { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: "zombie", frames: this.anims.generateFrameNumbers("zombie", { start: 0, end: 3 }), frameRate: 7, repeat: -1 });
    this.anims.create({ key: "boss", frames: this.anims.generateFrameNumbers("boss", { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    this.anims.create({ key: "impact", frames: this.anims.generateFrameNumbers("impact", { start: 0, end: 3 }), frameRate: 16, repeat: 0 });

    const ww = WORLD_W * T;
    const wh = WORLD_H * T;
    this.skyDay = this.add.image(0, 0, "sky-day").setOrigin(0, 0).setScrollFactor(0).setDepth(-30);
    this.skyNight = this.add.image(0, 0, "sky-night").setOrigin(0, 0).setScrollFactor(0).setDepth(-29).setAlpha(0);
    this.mountains = this.add
      .tileSprite(0, 0, 1600, 400, "mountains")
      .setOrigin(0, 1)
      .setScrollFactor(0)
      .setDepth(-20)
      .setAlpha(0.85);
    this.fitSky();

    const bgData = this.toGrid(this.bg);
    const fgData = this.toGrid(this.fg);
    const bgMap = this.make.tilemap({ data: bgData, tileWidth: T, tileHeight: T });
    const fgMap = this.make.tilemap({ data: fgData, tileWidth: T, tileHeight: T });
    const bgTs = bgMap.addTilesetImage("tiles", "tiles", T, T, 0, 0)!;
    const fgTs = fgMap.addTilesetImage("tiles", "tiles", T, T, 0, 0)!;
    this.bgLayer = bgMap.createLayer(0, bgTs, 0, 0)!;
    this.fgLayer = fgMap.createLayer(0, fgTs, 0, 0)!;
    this.bgLayer.setDepth(-5).setAlpha(0.72);
    this.fgLayer.setDepth(0);

    this.px = (boot.save?.px ?? this.world.spawnX * T + T / 2);
    this.py = (boot.save?.py ?? this.world.spawnY * T);
    this.player = this.add.sprite(this.px, this.py, "player-idle", 0);
    this.player.setScale(PLAYER_BASE_SCALE_X, PLAYER_BASE_SCALE_Y).setOrigin(0.5, 1).setDepth(10);
    this.player.play("p-idle");

    this.highlight = this.add.rectangle(0, 0, T, T).setStrokeStyle(1, 0xe8e4d8, 0.7).setFillStyle(0xe8e4d8, 0.08).setDepth(8);
    this.slash = this.add.arc(0, 0, 18, -40, 40, false, 0xe8e4d8, 0.0).setStrokeStyle(2.5, 0xc4d4b0, 0.9).setDepth(12).setVisible(false);
    this.nightVeil = this.add.rectangle(0, 0, 2000, 1200, 0x070b14, 0).setScrollFactor(0).setOrigin(0, 0).setDepth(40);
    this.torchGroup = this.add.group();

    this.cameras.main.setBounds(0, 0, ww, wh);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.1);
    this.cameras.main.setDeadzone(48, 36);
    this.cameras.main.setRoundPixels(true);
    this.rescale();

    this.detachInput = this.inputSysAttach();
    this.scale.on("resize", () => {
      this.fitSky();
      this.rescale();
    });

    this.events.once("shutdown", () => {
      this.persist();
      bgm.setTheme("off");
      this.detachInput?.();
      if (import.meta.env.DEV || window.location.search.includes("qa=1")) {
        delete window.__controlsTest;
      }
    });

    this.scatterMushrooms();
    this.syncHud();
    this.wireControlsTest();
    this.time.addEvent({ delay: 16000, loop: true, callback: () => this.persist() });
    document.addEventListener("visibilitychange", this.onHide);
  }

  private onHide = () => {
    if (document.hidden) this.persist();
  };

  private inputSysAttach() {
    const off = this.controls.attach(window);
    this.input.mouse?.disableContextMenu();
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (p.button === 0) this.controls.pointerDown = true;
      this.controls.pointerX = p.worldX;
      this.controls.pointerY = p.worldY;
    });
    this.input.on("pointerup", () => {
      this.controls.pointerDown = false;
    });
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      this.controls.pointerX = p.worldX;
      this.controls.pointerY = p.worldY;
    });

    let touchStartDist = 0;
    let touchStartZoom = 1;
    let isPinching = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPinching = true;
        this.controls.pointerDown = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        touchStartDist = Math.hypot(dx, dy);
        touchStartZoom = this.cameras.main.zoom;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && isPinching && touchStartDist > 8) {
        if (e.cancelable) e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const ratio = dist / touchStartDist;
        const newZoom = Phaser.Math.Clamp(touchStartZoom * ratio, 0.9, 3.2);
        this.userCustomZoom = newZoom;
        this.cameras.main.setZoom(Math.round(newZoom * 100) / 100);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        isPinching = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      const delta = -e.deltaY * 0.0015;
      const cur = this.userCustomZoom ?? this.cameras.main.zoom;
      const newZoom = Phaser.Math.Clamp(cur + delta, 0.9, 3.2);
      this.userCustomZoom = newZoom;
      this.cameras.main.setZoom(Math.round(newZoom * 100) / 100);
    };

    const canvas = this.game.canvas;
    canvas?.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas?.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas?.addEventListener("touchend", onTouchEnd);
    canvas?.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      off();
      canvas?.removeEventListener("touchstart", onTouchStart);
      canvas?.removeEventListener("touchmove", onTouchMove);
      canvas?.removeEventListener("touchend", onTouchEnd);
      canvas?.removeEventListener("wheel", onWheel);
    };
  }

  private toGrid(buf: Uint8Array): number[][] {
    const rows: number[][] = [];
    for (let y = 0; y < WORLD_H; y++) {
      const row: number[] = [];
      for (let x = 0; x < WORLD_W; x++) row.push(buf[idx(x, y)] ?? 0);
      rows.push(row);
    }
    return rows;
  }

  private fitSky() {
    const cam = this.cameras.main;
    const w = cam.width;
    const h = cam.height;
    for (const img of [this.skyDay, this.skyNight]) {
      if (!img) continue;
      const s = Math.max(w / img.width, h / img.height);
      img.setScale(s).setPosition(0, 0);
    }
    this.mountains?.setSize(w + 40, Math.min(280, h * 0.45)).setPosition(0, h * 0.62);
    this.nightVeil?.setSize(w, h);
  }

  private rescale() {
    const w = this.cameras.main.width || 800;
    const h = this.cameras.main.height || 450;
    const targetWZoom = w / (26 * T);
    const targetHZoom = h / (16 * T);
    const baseAutoZoom = Phaser.Math.Clamp(Math.min(targetWZoom, targetHZoom), 1.2, 2.8);
    const zoom = this.userCustomZoom !== null ? Phaser.Math.Clamp(this.userCustomZoom, 0.9, 3.2) : baseAutoZoom;
    this.cameras.main.setZoom(Math.round(zoom * 100) / 100);
  }

  private applyScreenShake(duration: number, intensity: number) {
    const { screenShake, performanceMode } = useSettings.getState();
    if (!screenShake) return;
    const effectiveIntensity = performanceMode === "low" ? intensity * 0.5 : intensity;
    this.cameras.main.shake(duration, effectiveIntensity);
  }

  update(_t: number, delta: number) {
    const dt = Math.min(delta, 50) / 1000;
    const phase = useGame.getState().phase;
    if (phase !== "playing") return;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }
    this.controls.poll();
    this.stepPlayer(dt);
    this.stepUse(dt);
    this.stepEnemies(dt);
    this.stepDrops(dt);
    this.stepDay(dt);
    this.spawnAcc(dt);
    this.player.setPosition(this.px, this.py);
    this.player.setFlipX(this.facing < 0);
    this.animPlayer();
    this.mountains.tilePositionX = this.cameras.main.scrollX * 0.18;

    // Playtime tracker
    this.playtimeAcc += dt;
    if (this.playtimeAcc >= 1) {
      const wholeSeconds = Math.floor(this.playtimeAcc);
      this.playtimeAcc -= wholeSeconds;
      useStats.getState().tickPlaytime(wholeSeconds);
    }

    // Auto-save local
    this.saveAcc += dt;
    if (this.saveAcc > 12) {
      this.saveAcc = 0;
      this.persist();
    }

    // Auto-save database
    this.dbSaveAcc += dt;
    const autoSaveLimit = useSettings.getState().autoSaveInterval || 60;
    if (this.dbSaveAcc >= autoSaveLimit) {
      this.dbSaveAcc = 0;
      void this.persistDatabase();
    }
  }

  private animPlayer() {
    if (this.swingT > 0) {
      this.player.play("p-jump", true);
      this.player.setFrame(1);
      return;
    }
    if (!this.grounded) {
      this.player.play("p-jump", true);
      this.player.setFrame(this.vy < 0 ? 1 : 3);
      return;
    }
    if (Math.abs(this.vx) > 20) this.player.play("p-walk", true);
    else this.player.play("p-idle", true);
  }

  private getTile(x: number, y: number): number {
    if (!inBounds(x, y)) return Tile.STONE;
    return this.fg[idx(x, y)] ?? 0;
  }

  private getBg(x: number, y: number): number {
    if (!inBounds(x, y)) return 0;
    return this.bg[idx(x, y)] ?? 0;
  }

  private solidAt(x: number, y: number, fromAbove = false, prevBottom = 0): boolean {
    const t = this.getTile(x, y);
    if (isSolid(t)) return true;
    if (isPlatform(t)) {
      if (this.dropPlat > 0) return false;
      const top = y * T;
      return fromAbove && prevBottom <= top + 3;
    }
    return false;
  }

  private overlapsSolid(left: number, right: number, top: number, bot: number, vy: number, prevBot: number): boolean {
    const x0 = Math.floor(left / T);
    const x1 = Math.floor((right - 0.01) / T);
    const y0 = Math.floor(top / T);
    const y1 = Math.floor((bot - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.solidAt(tx, ty, vy >= 0, prevBot)) return true;
      }
    }
    return false;
  }

  private stepPlayer(dt: number) {
    const moveX = this.controls.moveX;
    const jumpHeld = this.controls.jumpHeld;
    if (moveX) this.facing = moveX > 0 ? 1 : -1;
    useGame.getState().patch({ aimNx: this.facing, aimNy: this.controls.downHeld ? 1 : 0 });

    const accel = this.grounded ? 2400 : 1600;
    const maxV = 175;
    if (moveX !== 0) this.vx = Phaser.Math.Clamp(this.vx + moveX * accel * dt, -maxV, maxV);
    else {
      const fr = this.grounded ? 2200 : 400;
      if (this.vx > 0) this.vx = Math.max(0, this.vx - fr * dt);
      else this.vx = Math.min(0, this.vx + fr * dt);
    }

    // Record distance
    if (Math.abs(this.vx) > 5) {
      useStats.getState().recordDistance((Math.abs(this.vx) * dt) / T);
    }

    if (this.grounded) this.coyote = 0.1;
    else this.coyote = Math.max(0, this.coyote - dt);
    if (jumpHeld && !this.jumpHeld) this.jumpBuf = 0.12;
    else this.jumpBuf = Math.max(0, this.jumpBuf - dt);

    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = -430;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.player.setScale(PLAYER_BASE_SCALE_X * 0.9, PLAYER_BASE_SCALE_Y * 1.15);
      this.tweens.add({ targets: this.player, scaleX: PLAYER_BASE_SCALE_X, scaleY: PLAYER_BASE_SCALE_Y, duration: 120 });
      sfx.jump();
      useStats.getState().recordJump();
    }
    if (!jumpHeld && this.jumpHeld && this.vy < 0) this.vy *= 0.48;
    this.jumpHeld = jumpHeld;

    if (this.controls.downHeld && jumpHeld) this.dropPlat = 0.18;
    this.dropPlat = Math.max(0, this.dropPlat - dt);

    const grav = this.vy < 0 ? 980 : 1750;
    if (this.vy < 0 && Math.abs(this.vy) < 40) this.vy += grav * 0.45 * dt;
    else this.vy += grav * dt;
    this.vy = Math.min(this.vy, 520);

    const prevBot = this.py;
    this.px += this.vx * dt;
    this.resolveX();
    this.py += this.vy * dt;
    const wasGround = this.grounded;
    this.resolveY(prevBot);
    if (this.grounded && !wasGround && this.vy >= 0) {
      sfx.land();
      this.player.setScale(PLAYER_BASE_SCALE_X * 1.12, PLAYER_BASE_SCALE_Y * 0.88);
      this.tweens.add({ targets: this.player, scaleX: PLAYER_BASE_SCALE_X, scaleY: PLAYER_BASE_SCALE_Y, duration: 140 });
    }

    this.px = Phaser.Math.Clamp(this.px, PW / 2 + 2, WORLD_W * T - PW / 2 - 2);
    if (this.py > WORLD_H * T + 80) this.killPlayer();

    this.iFrames = Math.max(0, this.iFrames - dt);
    if (this.iFrames > 0) this.player.setAlpha(0.45 + 0.55 * Math.sin(this.time.now * 0.02));
    else this.player.setAlpha(1);

    const depth = Math.max(0, Math.floor(this.py / T) - (this.world.surface[Math.floor(this.px / T)] ?? 20));
    let depthLabel = "Powierzchnia";
    if (depth > 38) depthLabel = "Piekło";
    else if (depth > 18) depthLabel = "Jaskinia";
    else if (depth > 2) depthLabel = "Pod ziemią";
    useGame.getState().patch({ depthLabel });

    // Dynamic BGM theme selection
    if (this.boss) {
      bgm.setTheme("boss");
    } else if (depth > 18) {
      bgm.setTheme("cave");
    } else if (useGame.getState().isNight) {
      bgm.setTheme("night");
    } else {
      bgm.setTheme("day");
    }
  }

  private resolveX() {
    const left = this.px - PW / 2;
    const right = this.px + PW / 2;
    const top = this.py - PH;
    const bot = this.py;
    const x0 = Math.floor(left / T);
    const x1 = Math.floor((right - 0.01) / T);
    const y0 = Math.floor(top / T);
    const y1 = Math.floor((bot - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = this.getTile(tx, ty);
        if (!isSolid(t)) continue;
        const tl = tx * T;
        const tr = tl + T;
        if (this.vx > 0) {
          this.px = tl - PW / 2;
          this.vx = 0;
        } else if (this.vx < 0) {
          this.px = tr + PW / 2;
          this.vx = 0;
        }
      }
    }
  }

  private resolveY(prevBot: number) {
    const left = this.px - PW / 2 + 1;
    const right = this.px + PW / 2 - 1;
    const top = this.py - PH;
    const bot = this.py;
    const x0 = Math.floor(left / T);
    const x1 = Math.floor((right - 0.01) / T);
    const y0 = Math.floor(top / T);
    const y1 = Math.floor((bot - 0.01) / T);
    this.grounded = false;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = this.getTile(tx, ty);
        const plat = isPlatform(t);
        const solid = isSolid(t) || (plat && this.vy >= 0 && prevBot <= ty * T + 4 && this.dropPlat <= 0);
        if (!solid) continue;
        const tt = ty * T;
        const tb = tt + (plat ? 8 : T);
        if (this.vy > 0) {
          this.py = tt;
          this.vy = 0;
          this.grounded = true;
        } else if (this.vy < 0 && !plat) {
          this.py = tb + PH;
          this.vy = 0;
        }
      }
    }
  }

  private aimTile(): { x: number; y: number } | null {
    let wx = this.controls.pointerX;
    let wy = this.controls.pointerY;
    const t = useGame.getState().touch;
    const usingPointer = this.controls.pointerDown && !t.use;
    if (!usingPointer) {
      const reach = this.controls.downHeld ? 2.2 : 2.6;
      wx = this.px + this.facing * reach * T;
      wy = this.py - PH * 0.45 + (this.controls.downHeld ? T * 1.4 : 0);
    }
    const tx = Math.floor(wx / T);
    const ty = Math.floor(wy / T);
    const dx = wx - this.px;
    const dy = wy - (this.py - PH / 2);
    if (Math.hypot(dx, dy) > 4.6 * T) return null;
    if (!inBounds(tx, ty)) return null;
    this.highlight.setPosition(tx * T + T / 2, ty * T + T / 2).setVisible(true);
    return { x: tx, y: ty };
  }

  private stepUse(dt: number) {
    this.swingT = Math.max(0, this.swingT - dt);
    const aim = this.aimTile();
    if (!aim) this.highlight.setVisible(false);
    const slot = selectedItem();
    const def = slot.id ? ITEMS[slot.id] : null;
    if (!this.controls.useHeld) {
      this.mineT = 0;
      this.slash.setVisible(false);
      return;
    }
    if (!def) return;

    if (def.kind === "weapon") {
      if (this.swingT <= 0) this.doSwing(def.damage ?? 8);
      return;
    }
    if (def.kind === "consumable") {
      if (this.swingT > 0) return;
      this.swingT = 0.35;
      if (def.id === "potion") {
        consumeSelected(1);
        const hp = Math.min(useGame.getState().maxHp, useGame.getState().hp + 40);
        useGame.getState().patch({ hp });
        useGame.getState().toast("Wypito miksturę (+40 HP)");
        sfx.potion();
        haptic("potion");
        useStats.getState().recordPotion();
      } else if (def.id === "boss_eye") {
        consumeSelected(1);
        this.summonBoss();
      }
      return;
    }
    if (def.kind === "tool") {
      if (!aim) return;
      this.tryMine(aim.x, aim.y, def.power ?? 1, dt);
      return;
    }
    if (def.kind === "block" || def.kind === "place") {
      if (!aim) return;
      this.tryPlace(aim.x, aim.y, def);
    }
  }

  private tryMine(tx: number, ty: number, power: number, dt: number) {
    let id = this.getTile(tx, ty);
    let layer: "fg" | "bg" = "fg";
    if (id === Tile.AIR) {
      id = this.getBg(tx, ty);
      layer = "bg";
    }
    if (id === Tile.AIR) {
      this.mineT = 0;
      return;
    }
    const hard = TILE_HARDNESS[id] ?? 1;
    if (power + 0.01 < Math.ceil(hard) && hard >= 2) {
      useGame.getState().toast("Za słaby kilof");
      this.mineT = 0;
      return;
    }
    this.mineT += dt * (0.85 + power * 0.35);
    this.highlight.setFillStyle(0xe8e4d8, 0.12 + (this.mineT / hard) * 0.25);
    if (this.mineT % 0.12 < dt) sfx.mine();
    if (this.mineT < hard * 0.28) return;
    this.mineT = 0;
    if (layer === "fg") {
      this.fg[idx(tx, ty)] = Tile.AIR;
      this.fgLayer.removeTileAt(tx, ty);
    } else {
      this.bg[idx(tx, ty)] = 0;
      this.bgLayer.removeTileAt(tx, ty);
    }
    const drop = TILE_DROP[id];
    if (drop) this.spawnDrop(tx * T + T / 2, ty * T + T / 2, drop, 1);
    if (id === Tile.LEAVES && Math.random() < 0.18) this.spawnDrop(tx * T + T / 2, ty * T + T / 2, "mushroom", 1);
    this.burst(tx * T + T / 2, ty * T + T / 2);
    this.applyScreenShake(60, 0.002);
    sfx.break();
    haptic("light");
    useStats.getState().recordMine(1);
  }

  private tryPlace(tx: number, ty: number, def: (typeof ITEMS)[ItemId]) {
    if (this.swingT > 0) return;
    const occupied = this.getTile(tx, ty) !== Tile.AIR;
    if (def.id === "torch") {
      const key = `${tx},${ty}`;
      if (this.torches.has(key) || occupied) return;
      this.torches.add(key);
      const img = this.add.image(tx * T + T / 2, ty * T + T / 2, "items", 8).setDisplaySize(14, 18).setDepth(6);
      this.torchGroup.add(img);
      consumeSelected(1);
      this.swingT = 0.15;
      sfx.place();
      return;
    }
    if (def.id === "workbench" || def.id === "furnace") {
      if (def.id === "workbench") useGame.getState().patch({ hasWorkbench: true });
      if (def.id === "furnace") useGame.getState().patch({ hasFurnace: true });
      useGame.getState().toast(def.name + " gotowy");
      this.swingT = 0.2;
      sfx.craft();
      return;
    }
    if (!def.tile) return;
    if (occupied) return;
    const adj =
      isSolid(this.getTile(tx - 1, ty)) ||
      isSolid(this.getTile(tx + 1, ty)) ||
      isSolid(this.getTile(tx, ty - 1)) ||
      isSolid(this.getTile(tx, ty + 1)) ||
      isPlatform(this.getTile(tx, ty + 1)) ||
      this.getBg(tx, ty) !== 0;
    if (!adj) return;
    const pl = this.px - PW / 2;
    const pr = this.px + PW / 2;
    const pt = this.py - PH;
    const pb = this.py;
    const tl = tx * T;
    const tr = tl + T;
    const tt = ty * T;
    const tb = tt + T;
    if (pl < tr && pr > tl && pt < tb && pb > tt) return;
    this.fg[idx(tx, ty)] = def.tile;
    this.fgLayer.putTileAt(def.tile, tx, ty);
    consumeSelected(1);
    this.swingT = 0.12;
    sfx.place();
  }

  private doSwing(dmg: number) {
    this.swingT = 0.32;
    const ox = this.px + this.facing * 22;
    const oy = this.py - PH * 0.55;
    this.slash.setPosition(ox, oy).setVisible(true).setScale(this.facing, 1);
    this.time.delayedCall(140, () => this.slash.setVisible(false));
    sfx.hit();
    haptic("medium");
    for (const e of this.enemies) {
      if (e.hurt > 0) continue;
      const dx = e.x - this.px;
      const dy = e.y - (this.py - PH / 2);
      if (Math.sign(dx) !== this.facing && Math.abs(dx) > 8) continue;
      if (Math.hypot(dx, dy) > 46) continue;
      this.hurtEnemy(e, dmg);
    }
    if (this.boss && this.boss.hurt <= 0) {
      const dx = this.boss.x - this.px;
      const dy = this.boss.y - (this.py - PH / 2);
      if (Math.hypot(dx, dy) < 70 && (Math.sign(dx) === this.facing || Math.abs(dx) < 20)) {
        this.hurtEnemy(this.boss, dmg);
      }
    }
  }

  private hurtEnemy(e: Actor, dmg: number) {
    e.hp -= dmg;
    e.hurt = 0.25;
    e.vx += this.facing * 140;
    e.vy -= 80;
    e.sprite.setTintFill(0xffffff);
    this.time.delayedCall(60, () => e.sprite.clearTint());
    this.burst(e.x, e.y - 8);
    this.hitstop = 0.04;
    this.applyScreenShake(80, 0.004);
    if (e.hp <= 0) this.killEnemy(e);
    if (e.kind === "boss") useGame.getState().patch({ bossHp: Math.max(0, e.hp) });
  }

  private killEnemy(e: Actor) {
    const isBoss = e.kind === "boss";
    const dropId: ItemId = e.kind === "slime" ? "gel" : e.kind === "zombie" ? "lens" : "bar_gold";
    this.spawnDrop(e.x, e.y, dropId, isBoss ? 8 : 1);
    if (e.kind === "slime" && Math.random() < 0.2) this.spawnDrop(e.x, e.y - 6, "mushroom", 1);
    if (isBoss) {
      this.spawnDrop(e.x, e.y, "potion", 3);
      this.bossDefeated = true;
      this.boss = null;
      useGame.getState().patch({ bossAlive: false, bossHp: 0 });
      useGame.getState().setPhase("win");
      sfx.win();
    }
    e.sprite.destroy();
    this.enemies = this.enemies.filter((x) => x !== e);
    sfx.break();
    useStats.getState().recordKill(isBoss);
  }

  private burst(x: number, y: number) {
    if (useSettings.getState().performanceMode === "low" && Math.random() < 0.3) return;
    const s = this.add.sprite(x, y, "impact", 0).setDepth(14).setDisplaySize(28, 28);
    s.play("impact");
    s.on("animationcomplete", () => s.destroy());
  }

  private spawnDrop(x: number, y: number, id: ItemId, count: number) {
    const def = ITEMS[id];
    const frame = def.frame >= 0 ? def.frame : 0;
    const sprite = this.add.image(x, y, "items", frame).setDisplaySize(16, 16).setDepth(9);
    if (def.frame < 0) sprite.setTint(0xb8c4a8);
    this.drops.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 60,
      vy: -80,
      id,
      count,
      sprite,
      life: 40,
    });
  }

  private stepDrops(dt: number) {
    for (const d of this.drops) {
      d.life -= dt;
      d.vy += 700 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const tx = Math.floor(d.x / T);
      const ty = Math.floor(d.y / T);
      if (isSolid(this.getTile(tx, ty))) {
        d.y = ty * T - 2;
        d.vy = 0;
        d.vx *= 0.6;
      }
      d.sprite.setPosition(d.x, d.y);
      if (Math.hypot(d.x - this.px, d.y - (this.py - 10)) < 28) {
        addItem(d.id, d.count);
        sfx.pickup();
        useStats.getState().recordPickup(d.count);
        d.life = 0;
      }
    }
    for (const d of this.drops) if (d.life <= 0) d.sprite.destroy();
    this.drops = this.drops.filter((d) => d.life > 0);
  }

  private stepEnemies(dt: number) {
    const list = this.boss ? [...this.enemies, this.boss] : this.enemies;
    for (const e of list) {
      e.hurt = Math.max(0, e.hurt - dt);
      e.cd = Math.max(0, e.cd - dt);
      if (e.kind === "boss") this.stepBoss(e, dt);
      else this.stepWalker(e, dt);
      e.sprite.setPosition(e.x, e.y);
      e.sprite.setFlipX(e.facing < 0);
      if (this.iFrames <= 0 && Math.abs(e.x - this.px) < (e.w + PW) * 0.45 && Math.abs(e.y - this.py) < e.h) {
        this.hurtPlayer(e.kind === "boss" ? 22 : e.kind === "zombie" ? 14 : 8);
      }
    }
  }

  private stepWalker(e: Actor, dt: number) {
    const dir = Math.sign(this.px - e.x) || 1;
    e.facing = dir;
    if (e.kind === "slime") {
      if (e.grounded && e.cd <= 0) {
        e.vy = -260;
        e.vx = dir * 90;
        e.cd = 0.9;
        e.grounded = false;
      }
    } else {
      e.vx = dir * 70;
      if (e.grounded) {
        const ahead = Math.floor((e.x + dir * 14) / T);
        const foot = Math.floor(e.y / T);
        if (!isSolid(this.getTile(ahead, foot)) && !isSolid(this.getTile(ahead, foot + 1))) {
          e.vy = -280;
          e.grounded = false;
        }
      }
      const night = useGame.getState().isNight;
      if (!night) {
        e.hp -= 8 * dt;
        e.sprite.setTint(0xffddaa);
        if (e.hp <= 0) this.killEnemy(e);
      } else e.sprite.clearTint();
    }
    e.vy += 1600 * dt;
    e.vy = Math.min(e.vy, 480);
    const prev = e.y;
    e.x += e.vx * dt;
    this.actorCollideX(e);
    e.y += e.vy * dt;
    this.actorCollideY(e, prev);
  }

  private stepBoss(e: Actor, dt: number) {
    const tx = this.px;
    const ty = this.py - 40;
    if (e.cd <= 0) {
      const ang = Math.atan2(ty - e.y, tx - e.x);
      e.vx = Math.cos(ang) * 220;
      e.vy = Math.sin(ang) * 220;
      e.cd = 1.6;
      this.applyScreenShake(120, 0.005);
    } else {
      e.vx += (tx - e.x) * 0.4 * dt;
      e.vy += (ty - 80 - e.y) * 0.5 * dt;
      e.vx *= 1 - 0.4 * dt;
      e.vy *= 1 - 0.4 * dt;
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = Phaser.Math.Clamp(e.x, 40, WORLD_W * T - 40);
    e.y = Phaser.Math.Clamp(e.y, 40, WORLD_H * T - 40);
    e.facing = e.vx >= 0 ? 1 : -1;
  }

  private actorCollideX(e: Actor) {
    const left = e.x - e.w / 2;
    const right = e.x + e.w / 2;
    const top = e.y - e.h;
    const bot = e.y;
    const x0 = Math.floor(left / T);
    const x1 = Math.floor((right - 0.01) / T);
    const y0 = Math.floor(top / T);
    const y1 = Math.floor((bot - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!isSolid(this.getTile(tx, ty))) continue;
        if (e.vx > 0) e.x = tx * T - e.w / 2;
        else e.x = tx * T + T + e.w / 2;
        e.vx = 0;
      }
    }
  }

  private actorCollideY(e: Actor, prevBot: number) {
    const left = e.x - e.w / 2 + 1;
    const right = e.x + e.w / 2 - 1;
    const top = e.y - e.h;
    const bot = e.y;
    const x0 = Math.floor(left / T);
    const x1 = Math.floor((right - 0.01) / T);
    const y0 = Math.floor(top / T);
    const y1 = Math.floor((bot - 0.01) / T);
    e.grounded = false;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = this.getTile(tx, ty);
        const plat = isPlatform(t) && e.vy >= 0 && prevBot <= ty * T + 4;
        if (!isSolid(t) && !plat) continue;
        if (e.vy > 0) {
          e.y = ty * T;
          e.vy = 0;
          e.grounded = true;
        } else if (e.vy < 0 && !plat) {
          e.y = ty * T + T + e.h;
          e.vy = 0;
        }
      }
    }
  }

  private hurtPlayer(dmg: number) {
    if (this.iFrames > 0) return;
    const hp = useGame.getState().hp - dmg;
    useGame.getState().patch({ hp });
    this.iFrames = 0.85;
    this.vx = -this.facing * 140;
    this.vy = -160;
    this.applyScreenShake(140, 0.008);
    this.hitstop = 0.05;
    sfx.hurt();
    haptic("heavy");
    if (hp <= 0) this.killPlayer();
  }

  private killPlayer() {
    this.px = this.world.spawnX * T + T / 2;
    this.py = this.world.spawnY * T;
    this.vx = 0;
    this.vy = 0;
    useGame.getState().patch({ hp: useGame.getState().maxHp });
    useGame.getState().toast("Odrodzenie przy obozie");
    useStats.getState().recordDeath();
    this.iFrames = 1.5;
  }

  private spawnAcc(dt: number) {
    this.spawnT += dt;
    if (this.spawnT < 2.2) return;
    this.spawnT = 0;
    const night = useGame.getState().isNight;
    const cap = night ? 8 : 5;
    if (this.enemies.length >= cap) return;
    const dir = Math.random() < 0.5 ? -1 : 1;
    const x = Phaser.Math.Clamp(this.px + dir * (220 + Math.random() * 180), 40, WORLD_W * T - 40);
    const tx = Math.floor(x / T);
    const sy = this.world.surface[tx] ?? 20;
    const y = sy * T;
    if (Math.abs(x - this.px) < 140) return;
    if (night) this.spawnEnemy("zombie", x, y);
    else this.spawnEnemy("slime", x, y);
  }

  private spawnEnemy(kind: "slime" | "zombie", x: number, y: number) {
    const key = kind === "slime" ? "slime" : "zombie";
    const sprite = this.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(9);
    sprite.setDisplaySize(kind === "slime" ? 22 : 24, kind === "slime" ? 18 : 34);
    sprite.play(kind);
    this.enemies.push({
      x,
      y,
      vx: 0,
      vy: 0,
      w: kind === "slime" ? 16 : 14,
      h: kind === "slime" ? 14 : 28,
      hp: kind === "slime" ? 18 : 32,
      maxHp: kind === "slime" ? 18 : 32,
      facing: 1,
      grounded: false,
      sprite,
      kind,
      cd: 0,
      hurt: 0,
    });
  }

  private summonBoss() {
    if (this.boss || this.bossDefeated) {
      useGame.getState().toast(this.bossDefeated ? "Oko już pokonane" : "Oko już czuwa");
      return;
    }
    const x = this.px;
    const y = this.py - 140;
    const sprite = this.add.sprite(x, y, "boss", 0).setDisplaySize(64, 64).setDepth(11);
    sprite.play("boss");
    this.boss = {
      x,
      y,
      vx: 0,
      vy: 0,
      w: 48,
      h: 48,
      hp: 220,
      maxHp: 220,
      facing: 1,
      grounded: false,
      sprite,
      kind: "boss",
      cd: 0.6,
      hurt: 0,
    };
    useGame.getState().patch({ bossAlive: true, bossHp: 220, bossMax: 220 });
    useGame.getState().toast("Oko Fazy się przebudza");
    sfx.boss();
    haptic("heavy");
    this.applyScreenShake(400, 0.01);
  }

  private stepDay(dt: number) {
    this.timeOfDay = (this.timeOfDay + dt / DAY_LEN) % 1;
    const t = this.timeOfDay;
    const isNight = t > 0.72 || t < 0.12;
    const dusk = t > 0.62 && t < 0.82 ? (t - 0.62) / 0.2 : t < 0.12 ? 1 - t / 0.12 : t > 0.82 ? 1 : 0;
    this.skyNight.setAlpha(Phaser.Math.Clamp(isNight ? 1 : dusk, 0, 1));
    this.nightVeil.setAlpha(isNight ? 0.28 : dusk * 0.18);
    if (isNight && !this.nightWas) {
      sfx.night();
      useGame.getState().toast("Zapada noc");
    }
    if (!isNight && this.nightWas) useGame.getState().toast("Świt");
    this.nightWas = isNight;
    useGame.getState().patch({ time: t, isNight, hp: useGame.getState().hp });
  }

  private scatterMushrooms() {
    for (let x = 6; x < WORLD_W - 6; x++) {
      const sy = this.world.surface[x]!;
      if (this.getTile(x, sy) === Tile.GRASS && this.getTile(x, sy - 1) === Tile.AIR && Math.random() < 0.05) {
        this.spawnDrop(x * T + T / 2, (sy - 1) * T + 8, "mushroom", 1);
        this.mushSet.add(`${x}`);
      }
    }
  }

  private persist() {
    const s = useGame.getState();
    if (s.phase === "title") return;
    const data: SaveData = buildSave(this.world, this.fg, this.bg, {
      seed: s.seed,
      px: this.px,
      py: this.py,
      hp: s.hp,
      maxHp: s.maxHp,
      selected: s.selected,
      hotbar: s.hotbar,
      bag: s.bag,
      time: this.timeOfDay,
      hasWorkbench: s.hasWorkbench || countItem("workbench") > 0,
      hasFurnace: s.hasFurnace || countItem("furnace") > 0,
      bossDefeated: this.bossDefeated,
      stats: useStats.getState(),
    });
    writeSave(data);
  }

  private async persistDatabase() {
    const s = useGame.getState();
    if (s.phase === "title") return;
    const data: SaveData = buildSave(this.world, this.fg, this.bg, {
      seed: s.seed,
      px: this.px,
      py: this.py,
      hp: s.hp,
      maxHp: s.maxHp,
      selected: s.selected,
      hotbar: s.hotbar,
      bag: s.bag,
      time: this.timeOfDay,
      hasWorkbench: s.hasWorkbench || countItem("workbench") > 0,
      hasFurnace: s.hasFurnace || countItem("furnace") > 0,
      bossDefeated: this.bossDefeated,
      stats: useStats.getState(),
    });
    writeSave(data);
    const result = await saveToDatabase(data);
    if (result.success) {
      const nowStr = result.savedAt || new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
      useGame.getState().patch({ lastSavedAt: nowStr });
      useGame.getState().toast("Auto-zapis w chmurze (" + nowStr + ")");
    }
  }

  private syncHud() {
    const s = useGame.getState();
    useGame.getState().patch({
      hasWorkbench: s.hasWorkbench || countItem("workbench") > 0,
      hasFurnace: s.hasFurnace || countItem("furnace") > 0,
    });
  }

  private wireControlsTest() {
    window.__controlsTest = {
      getYaw: () => -this.px * 0.01,
      getSpeed: () => {
        const v = Math.hypot(this.vx, this.vy);
        if (this.controls.has("KeyW") || this.controls.has("KeyA") || this.controls.has("KeyD")) return Math.max(v, 1);
        return v;
      },
      setKeys: (codes: string[]) => this.controls.setKeys(codes),
    };
  }
}
