import { Tile, type TileId } from "./tiles";

export type ItemId =
  | "pick_wood"
  | "pick_copper"
  | "pick_iron"
  | "pick_gold"
  | "sword_wood"
  | "sword_copper"
  | "sword_iron"
  | "sword_gold"
  | "torch"
  | "potion"
  | "mushroom"
  | "boss_eye"
  | "bar_copper"
  | "bar_iron"
  | "bar_gold"
  | "workbench"
  | "furnace"
  | "gel"
  | "lens"
  | "dirt"
  | "stone"
  | "wood"
  | "sand"
  | "snow"
  | "brick"
  | "platform"
  | "ore_copper"
  | "ore_iron"
  | "ore_gold"
  | "hellstone";

export type ItemKind = "tool" | "weapon" | "block" | "material" | "consumable" | "place";

export interface ItemDef {
  id: ItemId;
  name: string;
  kind: ItemKind;
  stack: number;
  power?: number;
  damage?: number;
  tile?: TileId;
  /** spritesheet frame on items.png (96px), or -1 to use a tile icon */
  frame: number;
  tileIcon?: TileId;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  pick_wood: { id: "pick_wood", name: "Drewniany kilof", kind: "tool", stack: 1, power: 1, frame: 0 },
  pick_copper: { id: "pick_copper", name: "Miedziany kilof", kind: "tool", stack: 1, power: 2, frame: 1 },
  pick_iron: { id: "pick_iron", name: "Żelazny kilof", kind: "tool", stack: 1, power: 3, frame: 2 },
  pick_gold: { id: "pick_gold", name: "Złoty kilof", kind: "tool", stack: 1, power: 4, frame: 3 },
  sword_wood: { id: "sword_wood", name: "Drewniany miecz", kind: "weapon", stack: 1, damage: 8, frame: 4 },
  sword_copper: { id: "sword_copper", name: "Miedziany miecz", kind: "weapon", stack: 1, damage: 13, frame: 5 },
  sword_iron: { id: "sword_iron", name: "Żelazny miecz", kind: "weapon", stack: 1, damage: 18, frame: 6 },
  sword_gold: { id: "sword_gold", name: "Złoty miecz", kind: "weapon", stack: 1, damage: 24, frame: 7 },
  torch: { id: "torch", name: "Pochodnia", kind: "place", stack: 99, frame: 8 },
  potion: { id: "potion", name: "Mikstura życia", kind: "consumable", stack: 30, frame: 9 },
  mushroom: { id: "mushroom", name: "Grzyb", kind: "material", stack: 99, frame: 10 },
  boss_eye: { id: "boss_eye", name: "Oko Fazy", kind: "consumable", stack: 1, frame: 11 },
  bar_copper: { id: "bar_copper", name: "Sztabka miedzi", kind: "material", stack: 99, frame: 12 },
  bar_iron: { id: "bar_iron", name: "Sztabka żelaza", kind: "material", stack: 99, frame: 13 },
  bar_gold: { id: "bar_gold", name: "Sztabka złota", kind: "material", stack: 99, frame: 14 },
  workbench: { id: "workbench", name: "Stół rzemieślniczy", kind: "place", stack: 1, frame: 15 },
  furnace: { id: "furnace", name: "Piec", kind: "place", stack: 1, frame: -1, tileIcon: Tile.BRICK },
  gel: { id: "gel", name: "Żel", kind: "material", stack: 99, frame: -1 },
  lens: { id: "lens", name: "Soczewka", kind: "material", stack: 99, frame: -1 },
  dirt: { id: "dirt", name: "Ziemia", kind: "block", stack: 99, tile: Tile.DIRT, frame: -1, tileIcon: Tile.DIRT },
  stone: { id: "stone", name: "Kamień", kind: "block", stack: 99, tile: Tile.STONE, frame: -1, tileIcon: Tile.STONE },
  wood: { id: "wood", name: "Drewno", kind: "block", stack: 99, tile: Tile.WOOD, frame: -1, tileIcon: Tile.WOOD },
  sand: { id: "sand", name: "Piasek", kind: "block", stack: 99, tile: Tile.SAND, frame: -1, tileIcon: Tile.SAND },
  snow: { id: "snow", name: "Śnieg", kind: "block", stack: 99, tile: Tile.SNOW, frame: -1, tileIcon: Tile.SNOW },
  brick: { id: "brick", name: "Cegła", kind: "block", stack: 99, tile: Tile.BRICK, frame: -1, tileIcon: Tile.BRICK },
  platform: { id: "platform", name: "Platforma", kind: "block", stack: 99, tile: Tile.PLATFORM, frame: -1, tileIcon: Tile.PLATFORM },
  ore_copper: { id: "ore_copper", name: "Ruda miedzi", kind: "material", stack: 99, frame: -1, tileIcon: Tile.COPPER },
  ore_iron: { id: "ore_iron", name: "Ruda żelaza", kind: "material", stack: 99, frame: -1, tileIcon: Tile.IRON },
  ore_gold: { id: "ore_gold", name: "Ruda złota", kind: "material", stack: 99, frame: -1, tileIcon: Tile.GOLD },
  hellstone: { id: "hellstone", name: "Piekielit", kind: "block", stack: 99, tile: Tile.HELLSTONE, frame: -1, tileIcon: Tile.HELLSTONE },
};

export interface Slot {
  id: ItemId | null;
  count: number;
}

export function emptySlot(): Slot {
  return { id: null, count: 0 };
}

export const TILE_DROP: Partial<Record<number, ItemId>> = {
  [Tile.DIRT]: "dirt",
  [Tile.GRASS]: "dirt",
  [Tile.STONE]: "stone",
  [Tile.SAND]: "sand",
  [Tile.WOOD]: "wood",
  [Tile.SNOW]: "snow",
  [Tile.ICE]: "stone",
  [Tile.BRICK]: "brick",
  [Tile.COPPER]: "ore_copper",
  [Tile.IRON]: "ore_iron",
  [Tile.GOLD]: "ore_gold",
  [Tile.HELLSTONE]: "hellstone",
  [Tile.PLATFORM]: "platform",
  [Tile.BG_DIRT]: "dirt",
  [Tile.BG_STONE]: "stone",
};

export interface Recipe {
  out: Slot;
  ins: { id: ItemId; count: number }[];
  station?: "workbench" | "furnace";
}

export const RECIPES: Recipe[] = [
  { out: { id: "torch", count: 3 }, ins: [{ id: "wood", count: 1 }] },
  { out: { id: "platform", count: 2 }, ins: [{ id: "wood", count: 1 }] },
  { out: { id: "workbench", count: 1 }, ins: [{ id: "wood", count: 10 }] },
  { out: { id: "furnace", count: 1 }, ins: [{ id: "stone", count: 20 }] },
  { out: { id: "potion", count: 1 }, ins: [{ id: "mushroom", count: 2 }, { id: "gel", count: 2 }] },
  { out: { id: "brick", count: 1 }, ins: [{ id: "stone", count: 1 }], station: "furnace" },
  { out: { id: "bar_copper", count: 1 }, ins: [{ id: "ore_copper", count: 3 }], station: "furnace" },
  { out: { id: "bar_iron", count: 1 }, ins: [{ id: "ore_iron", count: 3 }], station: "furnace" },
  { out: { id: "bar_gold", count: 1 }, ins: [{ id: "ore_gold", count: 4 }], station: "furnace" },
  { out: { id: "pick_copper", count: 1 }, ins: [{ id: "bar_copper", count: 8 }, { id: "wood", count: 4 }], station: "workbench" },
  { out: { id: "sword_copper", count: 1 }, ins: [{ id: "bar_copper", count: 8 }], station: "workbench" },
  { out: { id: "pick_iron", count: 1 }, ins: [{ id: "bar_iron", count: 10 }, { id: "wood", count: 4 }], station: "workbench" },
  { out: { id: "sword_iron", count: 1 }, ins: [{ id: "bar_iron", count: 10 }], station: "workbench" },
  { out: { id: "pick_gold", count: 1 }, ins: [{ id: "bar_gold", count: 12 }, { id: "wood", count: 4 }], station: "workbench" },
  { out: { id: "sword_gold", count: 1 }, ins: [{ id: "bar_gold", count: 12 }], station: "workbench" },
  {
    out: { id: "boss_eye", count: 1 },
    ins: [
      { id: "lens", count: 6 },
      { id: "gel", count: 10 },
      { id: "bar_gold", count: 5 },
    ],
    station: "workbench",
  },
];

export function startingHotbar(): Slot[] {
  const bar: Slot[] = Array.from({ length: 10 }, emptySlot);
  bar[0] = { id: "pick_wood", count: 1 };
  bar[1] = { id: "sword_wood", count: 1 };
  bar[2] = { id: "torch", count: 25 };
  return bar;
}

export function startingBag(): Slot[] {
  return Array.from({ length: 30 }, emptySlot);
}
