import { useSettings } from "./settings";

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
  const c = ac();
  if (c && c.state === "suspended") {
    void c.resume();
  }
  bgm.start();
}

function beep(freq: number, dur: number, type: OscillatorType, gain = 0.05, slide = 0) {
  const { masterVolume, sfxVolume, sfxEnabled, muted } = useSettings.getState();
  if (muted || !sfxEnabled || masterVolume <= 0 || sfxVolume <= 0) return;

  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  
  const effectiveGain = gain * masterVolume * sfxVolume;
  g.gain.value = effectiveGain;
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
  potion: () => beep(680, 0.18, "sine", 0.06, 140),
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

// Procedural Ambient Music Synthesizer
type MusicTheme = "day" | "night" | "cave" | "boss" | "off";

class MusicSynth {
  private currentTheme: MusicTheme = "off";
  private timer: number | null = null;
  private isRunning = false;
  private step = 0;
  private masterGainNode: GainNode | null = null;

  // Pentatonic scales for calming, non-repetitive exploration music
  private dayNotes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; // C D E G A C
  private nightNotes = [220.00, 261.63, 293.66, 329.63, 349.23, 392.00]; // A minor
  private caveNotes = [130.81, 155.56, 174.61, 196.00, 233.08, 261.63]; // Low atmospheric
  private bossNotes = [110.00, 116.54, 130.81, 146.83, 164.81, 220.00]; // Tense chromatic

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.scheduleNext();
  }

  stop() {
    this.isRunning = false;
    if (this.timer) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  setTheme(theme: MusicTheme) {
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;
    this.step = 0;
  }

  private getMasterGain(): GainNode | null {
    const c = ac();
    if (!c) return null;
    if (!this.masterGainNode) {
      this.masterGainNode = c.createGain();
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1800;
      this.masterGainNode.connect(filter);
      filter.connect(c.destination);
    }
    return this.masterGainNode;
  }

  private scheduleNext = () => {
    if (!this.isRunning) return;

    const { muted, musicEnabled, masterVolume, musicVolume } = useSettings.getState();
    const effectiveVolume = muted || !musicEnabled ? 0 : masterVolume * musicVolume;

    if (effectiveVolume > 0 && this.currentTheme !== "off") {
      this.playNote(effectiveVolume);
    }

    const interval = this.currentTheme === "boss" ? 320 : this.currentTheme === "cave" ? 1400 : 750;
    this.timer = window.setTimeout(this.scheduleNext, interval);
  };

  private playNote(vol: number) {
    const c = ac();
    if (!c) return;

    const mg = this.getMasterGain();
    if (!mg) return;

    let notes = this.dayNotes;
    let dur = 0.6;
    let oscType: OscillatorType = "sine";
    let baseGain = 0.028;

    if (this.currentTheme === "night") {
      notes = this.nightNotes;
      dur = 0.9;
      oscType = "triangle";
      baseGain = 0.022;
    } else if (this.currentTheme === "cave") {
      notes = this.caveNotes;
      dur = 1.6;
      oscType = "triangle";
      baseGain = 0.035;
    } else if (this.currentTheme === "boss") {
      notes = this.bossNotes;
      dur = 0.28;
      oscType = "sawtooth";
      baseGain = 0.03;
    }

    const noteIdx = this.step % notes.length;
    // Some variation
    const freq = notes[noteIdx];
    this.step++;

    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = oscType;
    osc.frequency.setValueAtTime(freq, c.currentTime);

    const gValue = baseGain * vol;
    gain.gain.setValueAtTime(0.0001, c.currentTime);
    gain.gain.linearRampToValueAtTime(gValue, c.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);

    osc.connect(gain);
    gain.connect(mg);

    osc.start();
    osc.stop(c.currentTime + dur + 0.05);
  }
}

export const bgm = new MusicSynth();
