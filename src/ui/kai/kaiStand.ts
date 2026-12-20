// Kai's figurine stand (docs/mockups/kai-stand): Kai floats over a small
// round world and lives in it. Each stand has its own slow scene (butterflies,
// leaves, a fish, fireflies, snow, a glint) and Kai reacts to it, at random
// times from a weighted pool so it never reads as a loop. Off here: the
// scene stops, Kai lands and sleeps, the stand fades. Reduced motion: still.
import type { KaiAction, KaiInstance } from "./kaiLife";

export const KAI_STANDS = ["meadow", "bonsai", "island", "night", "snow", "plain"] as const;
export type KaiStand = (typeof KAI_STANDS)[number];

export const KAI_STAND_SVG: Record<KaiStand, string> = {
  meadow: `<svg viewBox="0 0 200 84"><defs><linearGradient id="ks-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86c46f"/><stop offset="1" stop-color="#4f8f46"/></linearGradient></defs><path d="M14 46v10c0 13 38 24 86 24s86-11 86-24V46z" fill="#2b2d31"/><ellipse cx="100" cy="46" rx="86" ry="24" fill="#3a3c41"/><ellipse cx="100" cy="42" rx="82" ry="21" fill="url(#ks-m)"/><rect x="38" y="16" width="4" height="18" rx="2" fill="#6b4f36"/><circle cx="40" cy="13" r="12" fill="#3f7a3a"/><circle cx="33" cy="20" r="8" fill="#468440"/><circle cx="47" cy="20" r="8" fill="#468440"/><circle cx="36" cy="10" r="4" fill="#5c9a50"/><rect x="157" y="20" width="3.5" height="14" rx="2" fill="#6b4f36"/><circle cx="159" cy="17" r="9" fill="#4a8a42"/><circle cx="153" cy="22" r="6" fill="#4f9046"/><circle cx="165" cy="22" r="6" fill="#4f9046"/><g stroke="#2f6a2c" stroke-width="1.6" stroke-linecap="round"><path d="M64 50l-2-6M66 50l1-7M68 50l3-5M132 54l-2-6M134 54l1-7M136 54l3-5"/></g><g fill="#f4f1e6"><circle cx="58" cy="40" r="2"/><circle cx="142" cy="44" r="2"/><circle cx="120" cy="56" r="1.6"/><circle cx="76" cy="58" r="1.6"/></g><g fill="#f3c6d6"><circle cx="150" cy="40" r="1.6"/><circle cx="54" cy="52" r="1.6"/></g><ellipse cx="148" cy="54" rx="6" ry="3.5" fill="#9a9c9f"/></svg>`,
  bonsai: `<svg viewBox="0 0 200 84"><path d="M18 48v8c0 12 37 22 82 22s82-10 82-22v-8z" fill="#3b3d42"/><ellipse cx="100" cy="48" rx="82" ry="22" fill="#5c5f66"/><ellipse cx="100" cy="46" rx="78" ry="19" fill="#6c6f76"/><ellipse cx="70" cy="48" rx="22" ry="7" fill="#5f9a52"/><ellipse cx="136" cy="52" rx="16" ry="5" fill="#5f9a52"/><path d="M152 44c-3-9 5-14 0-26" stroke="#5a4330" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#4d8b45"><ellipse cx="146" cy="17" rx="16" ry="7"/><ellipse cx="163" cy="25" rx="11" ry="5"/><ellipse cx="141" cy="27" rx="8" ry="4"/></g><ellipse cx="50" cy="54" rx="7" ry="4" fill="#8a8d92"/><ellipse cx="60" cy="57" rx="4" ry="2.5" fill="#9a9da2"/></svg>`,
  island: `<svg viewBox="0 0 200 84"><ellipse cx="100" cy="56" rx="92" ry="25" fill="#1f3c55"/><ellipse cx="100" cy="54" rx="88" ry="22" fill="#2f5f86"/><g stroke="#8fc3e8" stroke-width="1.4" fill="none" opacity=".6" stroke-linecap="round"><path d="M22 58q6-3 12 0M168 62q6-3 12 0M150 70q5-2 10 0"/></g><path d="M44 50c0 10 25 16 56 16s56-6 56-16-25-14-56-14-56 4-56 14z" fill="#b99a6a"/><ellipse cx="100" cy="46" rx="52" ry="12" fill="#6fae5c"/><rect x="138" y="20" width="3" height="20" fill="#6b4f36"/><path d="M139.5 4l11 16h-22zM139.5 12l13 18h-26z" fill="#3e7a44"/><g stroke="#2f6a2c" stroke-width="1.5" stroke-linecap="round"><path d="M64 48l-2-5M66 48l1-6M120 50l-1-5M122 50l2-5"/></g></svg>`,
  night: `<svg viewBox="0 0 200 84"><path d="M14 46v10c0 13 38 24 86 24s86-11 86-24V46z" fill="#1c1f2b"/><ellipse cx="100" cy="46" rx="86" ry="24" fill="#2a2e3d"/><ellipse cx="100" cy="42" rx="82" ry="21" fill="#2f4a3c"/><g fill="#24392f"><circle cx="42" cy="16" r="12"/><circle cx="34" cy="22" r="8"/><circle cx="50" cy="22" r="8"/><circle cx="160" cy="20" r="9"/></g><rect x="40" y="20" width="4" height="16" rx="2" fill="#3b2f26"/><rect x="158" y="24" width="3.5" height="12" rx="2" fill="#3b2f26"/><rect x="128" y="34" width="2" height="16" fill="#555a66"/><rect x="124.5" y="28" width="9" height="8" rx="2" fill="#ffe2a0" opacity=".95"/><g fill="#cfe3ff" opacity=".7"><circle cx="66" cy="50" r="1.4"/><circle cx="110" cy="58" r="1.2"/></g></svg>`,
  snow: `<svg viewBox="0 0 200 84"><path d="M14 46v10c0 13 38 24 86 24s86-11 86-24V46z" fill="#4a3a2e"/><ellipse cx="100" cy="46" rx="86" ry="24" fill="#5b4838"/><ellipse cx="100" cy="42" rx="82" ry="21" fill="#eef3f7"/><rect x="40" y="22" width="3" height="14" fill="#5a4330"/><path d="M41.5 4l11 18h-22zM41.5 12l13 18h-26z" fill="#2f5e48"/><path d="M41.5 4l5 7h-10z" fill="#fff"/><rect x="158" y="26" width="3" height="10" fill="#5a4330"/><path d="M159.5 12l9 14h-18z" fill="#2f5e48"/><path d="M159.5 12l4 6h-8z" fill="#fff"/><g fill="#dfe8ef"><ellipse cx="70" cy="52" rx="10" ry="3"/><ellipse cx="132" cy="54" rx="8" ry="2.5"/></g></svg>`,
  plain: `<svg viewBox="0 0 200 84"><defs><linearGradient id="ks-p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity=".05"/><stop offset=".5" stop-color="currentColor" stop-opacity=".18"/><stop offset="1" stop-color="currentColor" stop-opacity=".05"/></linearGradient></defs><path d="M22 46v8c0 12 35 21 78 21s78-9 78-21v-8z" fill="url(#ks-p)" stroke="currentColor" stroke-opacity=".18"/><ellipse cx="100" cy="46" rx="78" ry="20" fill="currentColor" fill-opacity=".07" stroke="currentColor" stroke-opacity=".28"/><path d="M40 40q60-14 120 0" stroke="currentColor" stroke-opacity=".25" fill="none"/></svg>`,
};

type Pool = [KaiAction | "event" | "blink", number][];
const POOL: Record<KaiStand, Pool> = {
  meadow: [["event", 3], ["nodSmall", 2], ["tilt", 2], ["lookAround", 1]],
  bonsai: [["event", 3], ["nodSmall", 2], ["tilt", 1], ["lookAround", 1]],
  island: [["event", 3], ["lookAround", 2], ["tilt", 1], ["nodSmall", 1]],
  night: [["event", 2], ["blink", 3], ["nodSmall", 1]],
  snow: [["event", 3], ["lookAround", 1], ["tilt", 1], ["nodSmall", 1]],
  plain: [["event", 2], ["tilt", 2], ["nodSmall", 2], ["lookAround", 1]],
};
/** How long Kai watches the moving thing after each scene beat. */
const FOLLOW_MS = 3000;
/** How long without pointer, key or scroll input before ambient motion holds still. */
const HUSH_AFTER_MS = 20000;
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
function pick<T>(pool: [T, number][]): T {
  let r = Math.random() * pool.reduce((t, [, w]) => t + w, 0);
  for (const [v, w] of pool) if ((r -= w) < 0) return v;
  return pool[0]![0];
}

export interface StandHandle {
  setStand(stand: KaiStand): void;
  setOff(off: boolean): void;
  destroy(): void;
}

/** Put `kaiEl` (the element Kai lives in) on a stand inside `host`. */
export function mountKaiStand(host: HTMLElement, kaiEl: HTMLElement, kai: KaiInstance | undefined, stand: KaiStand): StandHandle {
  const doc = host.ownerDocument;
  const still = doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
  host.classList.add("kai-fig");
  const standEl = doc.createElement("div");
  standEl.className = "kai-fig-stand";
  const glow = Object.assign(doc.createElement("div"), { className: "kai-fig-glow" });
  const shadow = Object.assign(doc.createElement("div"), { className: "kai-fig-shadow" });
  const hover = Object.assign(doc.createElement("div"), { className: "kai-fig-hover" });
  host.prepend(standEl, glow, shadow, hover);
  hover.append(kaiEl);

  let current = stand;
  let off = false;
  let timers: number[] = [];
  let looker = 0;
  let anims: Animation[] = [];
  let actors: HTMLElement[] = [];

  const later = (fn: () => void, ms: number): void => void timers.push(window.setTimeout(fn, ms));
  function stopScene(): void {
    for (const t of timers) clearTimeout(t);
    timers = [];
    clearInterval(looker);
    for (const a of anims) a.cancel?.();
    anims = [];
    for (const a of actors) a.remove();
    actors = [];
  }
  function actor(cls: string): HTMLElement {
    const a = Object.assign(doc.createElement("i"), { className: `kai-actor ${cls}` });
    host.append(a);
    actors.push(a);
    return a;
  }
  // Separate properties, so a CSS animation on `transform` (ring, glint) still adds to them.
  const place = (a: HTMLElement, x: number, y: number, r = 0, s = 1): void => {
    a.style.translate = `${x}px ${y}px`;
    a.style.rotate = `${r}deg`;
    a.style.scale = String(s);
  };

  // One looping path, sampled into keyframes and run by the browser itself
  // (Web Animations): nothing in the page's script runs per frame.
  const loop = (a: HTMLElement, ms: number, at: (u: number) => [number, number, number?], opts: KeyframeAnimationOptions = {}): Animation => {
    const frames = Array.from({ length: 41 }, (_, i) => {
      const [x, y, r = 0] = at(i / 40);
      return { translate: `${x}px ${y}px`, rotate: `${r}deg` };
    });
    const anim = a.animate(frames, { duration: ms, iterations: Infinity, ...opts });
    anims.push(anim);
    return anim;
  };

  function startScene(): void {
    stopScene();
    if (still || off || !kai || doc.hidden) return;
    const W = host.clientWidth || 200;
    const H = host.clientHeight || 170;
    const top = H * 0.62;
    const TAU = Math.PI * 2;
    let watch: HTMLElement | null = null;
    let resting = false;
    const antenna = (): { x: number; y: number } => {
      const r = hover.getBoundingClientRect();
      const f = host.getBoundingClientRect();
      return { x: r.left - f.left + r.width / 2, y: r.top - f.top - 4 };
    };
    let flight: Animation | null = null;

    if (current === "meadow") {
      for (const [c, ph] of [["#f6c453", 0], ["#b7d3ff", 0.5]] as const) {
        const a = actor("kai-bfly");
        a.style.setProperty("--c", c);
        a.innerHTML = "<i></i><i></i>";
        const anim = loop(a, 30000, (u) => {
          const v = (u + ph) * TAU;
          return [W / 2 + Math.sin(v) * W * 0.36 + Math.sin(3 * v) * 6, H * 0.36 + Math.cos(2 * v) * H * 0.16, Math.sin(4 * v) * 10];
        });
        if (!watch) { watch = a; flight = anim; }
      }
    } else if (current === "night") {
      for (let i = 0; i < 4; i++) {
        const a = actor("kai-firefly");
        const ph = i / 4;
        loop(a, 40000 + i * 3000, (u) => {
          const v = (u + ph) * TAU;
          return [W / 2 + Math.sin(v) * W * 0.38, H * 0.45 + Math.sin(2 * v + i) * H * 0.18];
        });
        anims.push(a.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 2600 + i * 500, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
        if (!watch) watch = a;
      }
    } else if (current === "snow") {
      for (let i = 0; i < 12; i++) {
        const a = actor("kai-flake");
        const x0 = rnd(0.08, 0.92) * W;
        const ms = rnd(12000, 20000);
        loop(a, ms, (u) => [x0 + Math.sin(u * TAU * 2) * 5, -6 + u * (top + 6)], { delay: -rnd(0, ms) });
      }
    } else if (current === "bonsai") {
      for (let i = 0; i < 2; i++) {
        const a = actor(`kai-leaf${i === 1 ? " pink" : ""}`);
        loop(a, 14000, (u) => [W * 0.74 - u * W * 0.4 + Math.sin(u * 10) * 9, H * 0.6 + u * (top - H * 0.6 + 8) - 6 + u * 10, u * 300], { delay: -i * 7000 });
        anims.push(a.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.9 }, { opacity: 0, offset: 1 }], { duration: 14000, iterations: Infinity, delay: -i * 7000 }));
        if (!watch) watch = a;
      }
    }

    const act = (a: KaiAction): void => kai.do(a);
    const events: Record<KaiStand, () => void> = {
      meadow: () => {
        const b = watch;
        if (!b || !flight) return;
        resting = true;
        flight.pause?.();
        b.classList.add("rest");
        const p = antenna();
        const land = b.animate([{ translate: `${p.x - 6}px ${p.y - 8}px`, rotate: "0deg" }], { duration: 1200, fill: "forwards", easing: "ease-out" });
        anims.push(land);
        kai.lookAt(b);
        kai.setMood("happy", 4500);
        later(() => { resting = false; b.classList.remove("rest"); land.cancel?.(); flight?.play?.(); act("wiggle"); }, 4500);
      },
      bonsai: () => { if (watch) kai.lookAt(watch); later(() => act("catch"), 700); },
      island: () => {
        const a = actor("kai-fish");
        const x = rnd(0.1, 0.25) * W;
        const jump = a.animate(Array.from({ length: 21 }, (_, i) => {
          const k = i / 20;
          return { translate: `${x + k * 34}px ${top + 10 - Math.sin(k * Math.PI) * H * 0.28}px`, rotate: `${-40 + k * 80}deg` };
        }), { duration: 1400 });
        anims.push(jump);
        jump.onfinish = () => {
          a.remove();
          const r = actor("kai-ring");
          place(r, x + 16, top + 14);
          later(() => r.remove(), 1600);
        };
        later(() => act("startle"), 300);
        later(() => kai.setMood("joyful", 2200), 1400);
      },
      night: () => { kai.lightAntenna(2200); later(() => act("stretch"), 2600); },
      snow: () => { act("shake"); later(() => kai.setMood("happy", 2000), 1300); },
      plain: () => { const g = actor("kai-glint"); place(g, rnd(0.25, 0.75) * W, top + 4); later(() => g.remove(), 1800); kai.lookAt(g); },
    };
    const pool = POOL[current];
    // Eyes follow the moving thing a couple of times a second, in short spells.
    // Following it nonstop kept Kai drawing every frame for as long as the page
    // was visible: about a third of a CPU core on the welcome page.
    const follow = (): void => {
      if (!watch) return;
      const w = watch;
      clearInterval(looker);
      looker = window.setInterval(() => { if (!resting) kai.lookAt(w); }, 500);
      later(() => clearInterval(looker), FOLLOW_MS);
    };
    const next = (): void => later(() => {
      const a = pick(pool);
      if (a === "event") events[current]();
      else if (a === "blink") kai.blink(true);
      else act(a);
      follow();
      next();
    }, rnd(9000, 18000));
    later(() => events[current](), rnd(3000, 6000));
    next();
    follow();
  }

  function render(): void {
    host.dataset.stand = current;
    standEl.innerHTML = KAI_STAND_SVG[current];
    host.classList.toggle("is-off", off);
    startScene();
  }

  // Ambient motion (the float, the butterflies) holds still after a while with
  // no input and picks up again on the next move. Left running, it redrew the
  // page every frame for as long as a Moat page stayed on screen.
  let hushTimer = 0;
  function hush(): void {
    for (const t of timers) clearTimeout(t);
    timers = [];
    clearInterval(looker);
    for (const a of anims) a.pause?.();
    host.classList.add("is-still");
  }
  const wake = (): void => {
    clearTimeout(hushTimer);
    hushTimer = window.setTimeout(hush, HUSH_AFTER_MS);
    if (!host.classList.contains("is-still")) return;
    host.classList.remove("is-still");
    startScene();
  };
  const INPUT = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"] as const;
  for (const e of INPUT) doc.addEventListener(e, wake, { passive: true });

  // Pause the scene while the page is hidden (a background tab costs nothing).
  const onVisible = (): void => {
    if (doc.hidden) return stopScene();
    host.classList.add("is-still");
    wake();
  };
  doc.addEventListener("visibilitychange", onVisible);
  render();
  wake();

  return {
    setStand(s) { current = s; render(); },
    setOff(o) { if (o === off) return; off = o; if (off) kai?.lookAt(null); render(); },
    destroy() {
      stopScene();
      clearTimeout(hushTimer);
      doc.removeEventListener("visibilitychange", onVisible);
      for (const e of INPUT) doc.removeEventListener(e, wake);
    },
  };
}
