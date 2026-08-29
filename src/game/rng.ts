export function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed: string, salt = 0) {
  const hashed = xmur3(seed)() ^ salt;
  const rng = mulberry32(hashed);
  return {
    next: rng,
    float: (a: number, b: number) => a + rng() * (b - a),
    int: (a: number, b: number) => a + Math.floor(rng() * (b - a + 1)),
    chance: (p: number) => rng() < p,
    pick: <T>(arr: readonly T[]) => arr[Math.floor(rng() * arr.length)]!,
  };
}

export function randomSeed(): string {
  const words = ["faza", "kopalnia", "szlam", "las", "ruda", "noc", "oko", "piasek", "snieg"];
  const a = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(Math.random() * 9000 + 1000);
  return `${a}-${n}`;
}
