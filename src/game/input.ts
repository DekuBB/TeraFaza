import { useGame, countItem, consumeItem } from "./store";
import { useSettings } from "./settings";
import { sfx } from "./audio";
import { haptic } from "./telegram";
import { useStats } from "./stats";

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
      const bindings = useSettings.getState().keybindings;
      const customCodes = Object.values(bindings);
      if (
        customCodes.includes(e.code) ||
        e.code.startsWith("Digit") ||
        e.code.startsWith("Arrow") ||
        e.code === "Space" ||
        e.code === "Escape" ||
        e.code === "Tab"
      ) {
        e.preventDefault();
      }

      this.keys.add(e.code);

      // Number keys for hotbar selection
      if (e.code.startsWith("Digit")) {
        const n = e.code === "Digit0" ? 9 : Number(e.code.slice(5)) - 1;
        if (n >= 0 && n < 10) useGame.getState().setSelected(n);
      }

      // Inventory Toggle
      if (
        e.code === bindings.inventory ||
        e.code === "KeyE" ||
        e.code === "KeyI" ||
        e.code === "Tab"
      ) {
        const phase = useGame.getState().phase;
        if (phase === "playing") useGame.getState().setPhase("inventory");
        else if (phase === "inventory") useGame.getState().setPhase("playing");
      }

      // Quick Heal
      if (e.code === bindings.heal || e.code === "KeyH") {
        this.quickHeal();
      }

      // Pause Menu / Settings Toggle
      if (e.code === bindings.pause || e.code === "Escape" || e.code === "KeyP") {
        const phase = useGame.getState().phase;
        if (phase === "playing") useGame.getState().setPhase("paused");
        else if (phase === "paused" || phase === "inventory" || phase === "settings" || phase === "howto") {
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

  quickHeal() {
    const s = useGame.getState();
    if (s.hp >= s.maxHp) return;

    if (countItem("potion") > 0) {
      consumeItem("potion", 1);
      s.patch({ hp: Math.min(s.maxHp, s.hp + 50) });
      sfx.potion();
      haptic("potion");
      useStats.getState().recordPotion();
      s.toast("Użyto mikstury leczenia (+50 HP) ✨");
    } else if (countItem("mushroom") > 0) {
      consumeItem("mushroom", 1);
      s.patch({ hp: Math.min(s.maxHp, s.hp + 15) });
      sfx.potion();
      haptic("potion");
      useStats.getState().recordPotion();
      s.toast("Zjedzono grzyba (+15 HP) 🍄");
    }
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
    const b = useSettings.getState().keybindings;
    let x = 0;
    if (this.has(b.left) || this.has("KeyA") || this.has("ArrowLeft") || t.left) x -= 1;
    if (this.has(b.right) || this.has("KeyD") || this.has("ArrowRight") || t.right) x += 1;
    if (t.analogX !== 0 && !t.left && !t.right) {
      x += t.analogX;
    }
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
    const b = useSettings.getState().keybindings;
    const gp = navigator.getGamepads?.()[0];
    return (
      this.has(b.jump) ||
      this.has("Space") ||
      this.has("KeyW") ||
      this.has("ArrowUp") ||
      t.jump ||
      (t.analogY < -0.65) ||
      Boolean(gp?.buttons[0]?.pressed)
    );
  }

  get downHeld() {
    const t = useGame.getState().touch;
    const b = useSettings.getState().keybindings;
    return this.has(b.down) || this.has("KeyS") || this.has("ArrowDown") || t.down || (t.analogY > 0.65);
  }

  get useHeld() {
    const t = useGame.getState().touch;
    const b = useSettings.getState().keybindings;
    const gp = navigator.getGamepads?.()[0];
    return (
      this.pointerDown ||
      this.has(b.use) ||
      this.has("KeyJ") ||
      this.has("ControlLeft") ||
      t.use ||
      Boolean(gp?.buttons[2]?.pressed)
    );
  }
}
