import { createNoise2D } from "simplex-noise";
import { makeRng, mulberry32, xmur3 } from "./rng";
import { idx, Tile, WORLD_H, WORLD_W, type TileId } from "./tiles";

export interface WorldData {
  fg: Uint8Array;
  bg: Uint8Array;
  spawnX: number;
  spawnY: number;
  surface: Int16Array;
}

export function generateWorld(seed: string): WorldData {
  const rng = makeRng(seed, 0x51);
  const noise2D = createNoise2D(mulberry32(xmur3(seed)() ^ 0x9e3779b9));
  const caveNoise = createNoise2D(mulberry32(xmur3(seed)() ^ 0x85ebca6b));
  const oreNoise = createNoise2D(mulberry32(xmur3(seed)() ^ 0xc2b2ae35));

  const fg = new Uint8Array(WORLD_W * WORLD_H);
  const bg = new Uint8Array(WORLD_W * WORLD_H);
  const surface = new Int16Array(WORLD_W);

  const fbm = (n: (x: number, y: number) => number, x: number, y: number) => {
    let v = 0;
    let a = 1;
    let f = 1;
    let s = 0;
    for (let o = 0; o < 4; o++) {
      v += n(x * f, y * f) * a;
      s += a;
      a *= 0.5;
      f *= 2;
    }
    return v / s;
  };

  for (let x = 0; x < WORLD_W; x++) {
    const nx = x / WORLD_W;
    const hill = fbm(noise2D, nx * 3.2, 0.2) * 10;
    const mid = fbm(noise2D, nx * 8.5, 1.7) * 4;
    let sy = Math.round(18 + hill + mid);
    if (x < 48) sy -= 2;
    if (x > WORLD_W - 50) sy += 1;
    sy = Math.max(10, Math.min(28, sy));
    surface[x] = sy;

    const desert = x > WORLD_W * 0.72;
    const snow = x < WORLD_W * 0.16;

    for (let y = 0; y < WORLD_H; y++) {
      const i = idx(x, y);
      if (y < sy) continue;

      const depth = y - sy;
      if (y > WORLD_H - 14) {
        fg[i] = Tile.HELLSTONE;
        bg[i] = Tile.BG_STONE;
        continue;
      }

      if (depth === 0) {
        fg[i] = snow ? Tile.SNOW : desert ? Tile.SAND : Tile.GRASS;
      } else if (depth < 6 + (snow ? 2 : 0)) {
        fg[i] = snow ? Tile.SNOW : desert ? Tile.SAND : Tile.DIRT;
      } else {
        fg[i] = snow && depth < 10 ? Tile.ICE : Tile.STONE;
      }
      bg[i] = depth < 8 ? Tile.BG_DIRT : Tile.BG_STONE;
    }
  }

  // Caves
  for (let x = 2; x < WORLD_W - 2; x++) {
    for (let y = surface[x]! + 4; y < WORLD_H - 12; y++) {
      const n = fbm(caveNoise, x * 0.045, y * 0.07);
      const open = n > 0.28 && n < 0.72 && Math.abs(n) > 0.12;
      const worm = Math.abs(caveNoise(x * 0.02, y * 0.03)) > 0.55;
      if (open || worm) {
        const i = idx(x, y);
        if (fg[i] !== Tile.HELLSTONE) fg[i] = Tile.AIR;
      }
    }
  }

  // Ore veins
  for (let x = 1; x < WORLD_W - 1; x++) {
    for (let y = surface[x]! + 5; y < WORLD_H - 8; y++) {
      const i = idx(x, y);
      if (fg[i] !== Tile.STONE && fg[i] !== Tile.ICE) continue;
      const o = oreNoise(x * 0.12, y * 0.12);
      const depth = y / WORLD_H;
      if (o > 0.62 && depth > 0.28) fg[i] = Tile.COPPER;
      if (o > 0.72 && depth > 0.42) fg[i] = Tile.IRON;
      if (o > 0.82 && depth > 0.55) fg[i] = Tile.GOLD;
    }
  }

  const plantTree = (tx: number) => {
    const sy = surface[tx]!;
    if (fg[idx(tx, sy)] !== Tile.GRASS && fg[idx(tx, sy)] !== Tile.SNOW) return;
    const h = rng.int(4, 7);
    for (let k = 1; k <= h; k++) {
      const y = sy - k;
      if (y <= 1) break;
      fg[idx(tx, y)] = Tile.WOOD;
    }
    const top = sy - h;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        if (Math.abs(dx) + Math.abs(dy) > 3) continue;
        const x = tx + dx;
        const y = top + dy;
        if (x <= 0 || x >= WORLD_W - 1 || y <= 0) continue;
        const i = idx(x, y);
        if (fg[i] === Tile.AIR) fg[i] = Tile.LEAVES;
      }
    }
  };

  for (let x = 8; x < WORLD_W - 8; x++) {
    if (x > WORLD_W * 0.7) continue;
    if (rng.chance(0.11)) {
      plantTree(x);
      x += 3;
    }
  }

  // Brick cabin near spawn
  const cx = Math.floor(WORLD_W * 0.48);
  const cy = surface[cx]! - 1;
  for (let dx = -4; dx <= 4; dx++) {
    for (let dy = -4; dy <= 0; dy++) {
      const x = cx + dx;
      const y = cy + dy;
      if (!x || x >= WORLD_W - 1 || y <= 1) continue;
      const i = idx(x, y);
      const wall = dx === -4 || dx === 4 || dy === -4;
      if (wall) fg[i] = Tile.BRICK;
      else if (dy === 0) fg[i] = Tile.WOOD;
      else fg[i] = Tile.AIR;
    }
  }
  fg[idx(cx - 4, cy - 1)] = Tile.AIR;
  fg[idx(cx + 2, cy - 2)] = Tile.PLATFORM;

  // Floating island
  const ix = Math.floor(WORLD_W * 0.33);
  const iy = 10;
  for (let dx = -6; dx <= 6; dx++) {
    for (let dy = 0; dy <= 3; dy++) {
      if (Math.abs(dx) + dy > 7) continue;
      const x = ix + dx;
      const y = iy + dy;
      if (x < 1 || x >= WORLD_W - 1) continue;
      fg[idx(x, y)] = dy === 0 ? Tile.GRASS : dy === 1 ? Tile.DIRT : Tile.STONE;
      if (dy === 2 && rng.chance(0.35)) fg[idx(x, y)] = Tile.GOLD;
    }
  }

  // Mushrooms on surface
  for (let x = 5; x < WORLD_W - 5; x++) {
    const y = surface[x]! - 1;
    if (fg[idx(x, surface[x]!)] === Tile.GRASS && fg[idx(x, y)] === Tile.AIR && rng.chance(0.04)) {
      // marked later as drops at gen time via surface scan in scene
    }
  }

  const spawnX = Math.floor(WORLD_W * 0.5);
  let spawnY = surface[spawnX]! - 2;
  while (spawnY > 2 && fg[idx(spawnX, spawnY)] !== Tile.AIR) spawnY--;
  while (spawnY < WORLD_H - 3 && fg[idx(spawnX, spawnY + 1)] === Tile.AIR) spawnY++;

  return { fg, bg, spawnX, spawnY, surface };
}

export function applyDiff(buf: Uint8Array, diff: Record<string, number>) {
  for (const [k, v] of Object.entries(diff)) {
    const [xs, ys] = k.split(",");
    const x = Number(xs);
    const y = Number(ys);
    if (x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H) buf[idx(x, y)] = v as TileId;
  }
}

export function captureDiff(original: Uint8Array, current: Uint8Array): Record<string, number> {
  const diff: Record<string, number> = {};
  for (let i = 0; i < current.length; i++) {
    if (current[i] !== original[i]) {
      const x = i % WORLD_W;
      const y = (i / WORLD_W) | 0;
      diff[`${x},${y}`] = current[i]!;
    }
  }
  return diff;
}
