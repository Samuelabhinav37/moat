// Settings > Kai: change the outfit, stand, mood and name picked on the
// welcome page. Kai sits big on its stand on the left; on the right each
// outfit is shown on its own (the hat, not Kai wearing it) and each stand as
// a small picture, like the colour swatches on a Gentle Monster product page.
import browser from "webextension-polyfill";
import type { KaiInstance } from "../ui/kai/kaiLife";
import { KAI_LOOKS, KAI_NAME_MAX, KAI_TEMPERS, applyKaiStyle, loadKaiStyle, saveKaiStyle, type KaiStyle } from "../ui/kai/kaiStyle";
import { KAI_STANDS, KAI_STAND_SVG, mountKaiStand } from "../ui/kai/kaiStand";

const cap = (k: string): string => k[0]!.toUpperCase() + k.slice(1);
const msg = (key: string, fallback: string): string => browser.i18n.getMessage(key) || fallback;
const LABEL = {
  look: (k: string) => msg(`kaiLook${cap(k)}`, cap(k)).split("|")[0]!,
  stand: (k: string) => msg(`kaiStand${cap(k)}`, cap(k)),
  temper: (k: string) => msg(`kdMood${cap(k)}`, cap(k)),
};

/** One costume on its own: dress a bare head, keep only the costume's picture. */
function accessory(doc: Document, look: string): SVGSVGElement | null {
  const root = doc.createElement("div");
  root.appendChild(Object.assign(doc.createElement("div"), { className: "kai-head" }));
  const bare = { root, id: `acc-${look}` } as unknown as KaiInstance & { _costume?: SVGSVGElement };
  window.dressKai?.(bare, look);
  const svg = bare._costume ?? null;
  svg?.getAnimations().forEach((a) => a.cancel());
  svg?.removeAttribute("class");
  return svg;
}

/** Crop each costume picture to what is drawn, once the page shows it (getBBox needs layout). */
function cropWhenShown(box: HTMLElement): void {
  const crop = (): boolean => {
    let done = true;
    for (const svg of box.querySelectorAll<SVGSVGElement>("svg[data-crop]")) {
      const g = svg.getBBox();
      if (!g.width) { done = false; continue; }
      const pad = Math.max(g.width, g.height) * 0.06;
      svg.setAttribute("viewBox", `${g.x - pad} ${g.y - pad} ${g.width + 2 * pad} ${g.height + 2 * pad}`);
      svg.removeAttribute("data-crop");
    }
    return done;
  };
  if (crop()) return;
  const seen = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && crop() && seen.disconnect());
  seen.observe(box);
}

function swatch(doc: Document, k: string, label: string, art: Node | null): HTMLButtonElement {
  const b = doc.createElement("button");
  b.type = "button";
  b.className = "id-swatch";
  b.setAttribute("role", "radio");
  b.setAttribute("aria-label", label);
  b.title = label;
  b.dataset.k = k;
  if (art) b.appendChild(art);
  else b.classList.add("none");
  return b;
}

function fill(doc: Document, box: HTMLElement, field: "look" | "stand" | "temper"): void {
  if (field === "temper") {
    box.replaceChildren(...KAI_TEMPERS.map((k) => {
      const b = Object.assign(doc.createElement("button"), { type: "button", textContent: LABEL.temper(k) });
      b.setAttribute("role", "radio");
      b.dataset.k = k;
      return b;
    }));
    return;
  }
  if (field === "stand") {
    box.replaceChildren(...KAI_STANDS.map((k) => {
      const art = doc.createElement("span");
      art.innerHTML = KAI_STAND_SVG[k]; // our own static drawings
      return swatch(doc, k, LABEL.stand(k), art);
    }));
    return;
  }
  box.replaceChildren(...KAI_LOOKS.map((k) => {
    const svg = k === "plain" ? null : accessory(doc, k);
    svg?.setAttribute("data-crop", "");
    return swatch(doc, k, LABEL.look(k), svg);
  }));
  cropWhenShown(box);
}

export async function initKaiSettings(doc: Document): Promise<void> {
  const $ = (id: string) => doc.getElementById(id)!;
  if (!doc.getElementById("kai-set")) return;
  const kai: KaiInstance | undefined = window.Kai?.($("kai-set"), { src: "characters/", imgWidth: 320, auto: true, calm: true });
  const style: KaiStyle = await loadKaiStyle().catch(() => ({ look: "plain", temper: "chatty", name: "", stand: "meadow" }) as KaiStyle);
  applyKaiStyle(kai, style);
  const fig = mountKaiStand($("kai-set-fig"), $("kai-set"), kai, style.stand);

  const groups = [
    ["kai-set-looks", "kai-v-look", "look"],
    ["kai-set-stands", "kai-v-stand", "stand"],
    ["kai-set-moods", "kai-v-mood", "temper"],
  ] as const;
  for (const [id, valueId, field] of groups) {
    const box = $(id);
    const show = (): void => {
      box.querySelectorAll<HTMLElement>("button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.k === style[field])));
      $(valueId).textContent = LABEL[field](style[field]);
    };
    fill(doc, box, field);
    show();
    box.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-k]");
      if (!b || b.dataset.k === style[field]) return;
      (style as unknown as Record<string, string>)[field] = b.dataset.k!;
      show();
      if (field === "stand") fig.setStand(style.stand);
      else applyKaiStyle(kai, style);
      kai?.do(field === "temper" ? "nod" : "hop");
      void saveKaiStyle(style);
    });
  }
  const name = $("kai-set-name") as HTMLInputElement;
  name.maxLength = KAI_NAME_MAX;
  name.value = style.name;
  name.addEventListener("change", () => {
    style.name = name.value.trim().slice(0, KAI_NAME_MAX);
    void saveKaiStyle(style);
    kai?.do("nod");
  });
}
