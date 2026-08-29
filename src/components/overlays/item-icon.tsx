import type { ItemId } from "@/game/items";
import { ITEMS } from "@/game/items";

const TILE_POS: Record<number, [number, number]> = {
  1: [0, 0],
  2: [1, 0],
  3: [2, 0],
  4: [3, 0],
  5: [0, 1],
  6: [1, 1],
  7: [2, 1],
  8: [3, 1],
  9: [0, 2],
  10: [1, 2],
  11: [2, 2],
  12: [3, 2],
  13: [0, 3],
  14: [1, 3],
  15: [2, 3],
  16: [3, 3],
};

export function ItemIcon({ id, size = 28 }: { id: ItemId; size?: number }) {
  const def = ITEMS[id];
  if (def.frame >= 0) {
    const col = def.frame % 4;
    const row = Math.floor(def.frame / 4);
    return (
      <span
        className="block bg-no-repeat"
        style={{
          width: size,
          height: size,
          backgroundImage: "url(/game/items.png)",
          backgroundSize: `${size * 4}px ${size * 4}px`,
          backgroundPosition: `-${col * size}px -${row * size}px`,
        }}
      />
    );
  }
  if (def.tileIcon) {
    const [c, r] = TILE_POS[def.tileIcon] ?? [0, 0];
    return (
      <span
        className="block"
        style={{
          width: size,
          height: size,
          backgroundImage: "url(/game/tiles.png)",
          backgroundSize: `${size * 4}px ${size * 4}px`,
          backgroundPosition: `-${c * size}px -${r * size}px`,
        }}
      />
    );
  }
  const color = id === "gel" ? "#6d9a6a" : id === "lens" ? "#c45c4a" : "#8b93a0";
  return <span className="block rounded-sm" style={{ width: size * 0.7, height: size * 0.7, background: color }} />;
}
