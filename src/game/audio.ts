let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ac();
}

function beep(freq: number, dur: number, type: OscillatorType, gain = 0.05, slide = 0) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur + 0.02);
}

export const sfx = {
  jump: () => beep(420, 0.09, "square", 0.04, -180),
  land: () => beep(90, 0.08, "triangle", 0.05),
  mine: () => beep(180 + Math.random() * 40, 0.05, "square", 0.04),
  break: () => beep(140, 0.12, "sawtooth", 0.06, -80),
  place: () => beep(320, 0.07, "triangle", 0.04),
  hit: () => beep(220, 0.08, "square", 0.06, -120),
  hurt: () => beep(110, 0.16, "sawtooth", 0.07, -40),
  pickup: () => beep(660, 0.1, "sine", 0.045, 220),
  craft: () => beep(520, 0.14, "triangle", 0.05, 80),
  night: () => beep(80, 0.4, "sine", 0.03),
  boss: () => {
    beep(70, 0.5, "sawtooth", 0.07, -20);
    beep(140, 0.4, "square", 0.04);
  },
  win: () => {
    beep(523, 0.18, "sine", 0.05);
    setTimeout(() => beep(659, 0.18, "sine", 0.05), 120);
    setTimeout(() => beep(784, 0.28, "sine", 0.05), 240);
  },
};
