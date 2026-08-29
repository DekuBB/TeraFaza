import { useGame } from "./store";

const GAME_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "KeyE",
  "KeyI",
  "KeyJ",
  "KeyK",
  "KeyP",
  "Escape",
  "Tab",
  "ControlLeft",
  "ControlRight",
  "Digit1",
  "Digit2",
  "Digit3",
  "Digit4",
  "Digit5",
  "Digit6",
  "Digit7",
  "Digit8",
  "Digit9",
  "Digit0",
]);

export class Input {
  keys = new Set<string>();
  injected = new Set<string>();
  pointerDown = false;
  pointerX = 0;
  pointerY = 0;
  just: string[] = [];
  private prev = new Set<string>();

  attach(target: HTMLElement | Window = window) {
    const down = (e: KeyboardEvent) => {
      if (GAME_CODES.has(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.code.startsWith("Digit")) {
        const n = e.code === "Digit0" ? 9 : Number(e.code.slice(5)) - 1;
        if (n >= 0 && n < 10) useGame.getState().setSelected(n);
      }
      if (e.code === "KeyE" || e.code === "KeyI" || e.code === "Tab") {
        const phase = useGame.getState().phase;
        if (phase === "playing") useGame.getState().setPhase("inventory");
        else if (phase === "inventory") useGame.getState().setPhase("playing");
      }
      if (e.code === "Escape" || e.code === "KeyP") {
        const phase = useGame.getState().phase;
        if (phase === "playing") useGame.getState().setPhase("paused");
        else if (phase === "paused" || phase === "inventory" || phase === "howto") {
          useGame.getState().setPhase("playing");
        }
      }
    };
    const up = (e: KeyboardEvent) => this.keys.delete(e.code);
    const blur = () => this.keys.clear();
    target.addEventListener("keydown", down as EventListener);
    target.addEventListener("keyup", up as EventListener);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.keys.clear();
    });
    return () => {
      target.removeEventListener("keydown", down as EventListener);
      target.removeEventListener("keyup", up as EventListener);
      window.removeEventListener("blur", blur);
    };
  }

  setKeys(codes: string[]) {
    this.injected = new Set(codes);
  }

  poll() {
    const held = new Set([...this.keys, ...this.injected]);
    this.just = [];
    for (const c of held) if (!this.prev.has(c)) this.just.push(c);
    this.prev = held;
  }

  has(code: string) {
    return this.keys.has(code) || this.injected.has(code);
  }

  get moveX() {
    const t = useGame.getState().touch;
    let x = 0;
    if (this.has("KeyA") || this.has("ArrowLeft") || t.left) x -= 1;
    if (this.has("KeyD") || this.has("ArrowRight") || t.right) x += 1;
    const gp = navigator.getGamepads?.()[0];
    if (gp && gp.mapping === "standard") {
      const ax = gp.axes[0] ?? 0;
      if (Math.abs(ax) > 0.2) x += Math.sign(ax);
      if (gp.buttons[14]?.pressed) x -= 1;
      if (gp.buttons[15]?.pressed) x += 1;
    }
    return Math.max(-1, Math.min(1, x));
  }

  get jumpHeld() {
    const t = useGame.getState().touch;
    const gp = navigator.getGamepads?.()[0];
    return (
      this.has("Space") ||
      this.has("KeyW") ||
      this.has("ArrowUp") ||
      t.jump ||
      Boolean(gp?.buttons[0]?.pressed)
    );
  }

  get downHeld() {
    const t = useGame.getState().touch;
    return this.has("KeyS") || this.has("ArrowDown") || t.down;
  }

  get useHeld() {
    const t = useGame.getState().touch;
    const gp = navigator.getGamepads?.()[0];
    return (
      this.pointerDown ||
      this.has("KeyJ") ||
      this.has("ControlLeft") ||
      t.use ||
      Boolean(gp?.buttons[2]?.pressed)
    );
  }
}
