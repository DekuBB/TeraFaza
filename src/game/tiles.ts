export const TILE_SIZE = 32;
export const WORLD_W = 200;
export const WORLD_H = 70;



export const Tile = {
  AIR: 0,
  DIRT: 1,
  GRASS: 2,
  STONE: 3,
  SAND: 4,
  WOOD: 5,
  LEAVES: 6,
  COPPER: 7,
  IRON: 8,
  GOLD: 9,
  SNOW: 10,
  ICE: 11,
  BRICK: 12,
  HELLSTONE: 13,
  PLATFORM: 14,
  BG_DIRT: 15,
  BG_STONE: 16,
} as const;

export type TileId = (typeof Tile)[keyof typeof Tile];

export const TILE_HARDNESS: Record<number, number> = {
  [Tile.DIRT]: 1,
  [Tile.GRASS]: 1,
  [Tile.SAND]: 1,
  [Tile.SNOW]: 1,
  [Tile.WOOD]: 1,
  [Tile.LEAVES]: 0.45,
  [Tile.PLATFORM]: 0.6,
  [Tile.STONE]: 2,
  [Tile.COPPER]: 2.2,
  [Tile.ICE]: 2,
  [Tile.BRICK]: 2.4,
  [Tile.BG_DIRT]: 1.2,
  [Tile.BG_STONE]: 2,
  [Tile.IRON]: 3.2,
  [Tile.GOLD]: 4,
  [Tile.HELLSTONE]: 4.5,
};

export const SOLID_TILES = new Set<number>([
  Tile.DIRT,
  Tile.GRASS,
  Tile.STONE,
  Tile.SAND,
  Tile.WOOD,
  Tile.LEAVES,
  Tile.COPPER,
  Tile.IRON,
  Tile.GOLD,
  Tile.SNOW,
  Tile.ICE,
  Tile.BRICK,
  Tile.HELLSTONE,
]);

export function isSolid(id: number): boolean {
  return SOLID_TILES.has(id);
}

export function isPlatform(id: number): boolean {
  return id === Tile.PLATFORM;
}

export function isBackground(id: number): boolean {
  return id === Tile.BG_DIRT || id === Tile.BG_STONE;
}

export function idx(x: number, y: number): number {
  return y * WORLD_W + x;
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H;
}
