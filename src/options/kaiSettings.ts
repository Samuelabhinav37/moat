// Settings > Kai: change the look, stand, mood and name picked on the
// welcome page. Kai on its stand shows each change as it's picked.
import browser from "webextension-polyfill";
import type { KaiInstance } from "../ui/kai/kaiLife";
import { KAI_LOOKS, KAI_NAME_MAX, KAI_TEMPERS, applyKaiStyle, loadKaiStyle, saveKaiStyle, type KaiStyle } from "../ui/kai/kaiStyle";
import { KAI_STANDS, mountKaiStand } from "../ui/kai/kaiStand";

const cap = (k: string): string => k[0]!.toUpperCase() + k.slice(1);
const msg = (key: string, fallback: string): string => browser.i18n.getMessage(key) || fallback;
const LABEL = {
  look: (k: string) => msg(`kaiLook${cap(k)}`, cap(k)).split("|")[0]!,
  stand: (k: string) => msg(`kaiStand${cap(k)}`, cap(k)),
  temper: (k: string) => msg(`kdMood${cap(k)}`, cap(k)),
};

function chips(box: HTMLElement, keys: readonly string[], label: (k: string) => string): void {
  box.replaceChildren(...keys.map((k) => {
    const b = box.ownerDocument.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.dataset.k = k;
    b.textContent = label(k);
    return b;
  }));
}
const mark = (box: HTMLElement, k: string): void =>
  box.querySelectorAll<HTMLElement>("button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.k === k)));

export async function initKaiSettings(doc: Document): Promise<void> {
  const $ = (id: string) => doc.getElementById(id)!;
  if (!doc.getElementById("kai-set")) return;
  const kai: KaiInstance | undefined = window.Kai?.($("kai-set"), { src: "characters/", imgWidth: 320, auto: true, calm: true });
  const style: KaiStyle = await loadKaiStyle().catch(() => ({ look: "plain", temper: "chatty", name: "", stand: "meadow" }) as KaiStyle);
  applyKaiStyle(kai, style);
  const fig = mountKaiStand($("kai-set-fig"), $("kai-set"), kai, style.stand);

  const groups = [
    ["kai-set-looks", KAI_LOOKS, LABEL.look, "look"],
    ["kai-set-stands", KAI_STANDS, LABEL.stand, "stand"],
    ["kai-set-moods", KAI_TEMPERS, LABEL.temper, "temper"],
  ] as const;
  for (const [id, keys, label, field] of groups) {
    const box = $(id);
    chips(box, keys, label);
    mark(box, style[field]);
    box.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-k]");
      if (!b || b.dataset.k === style[field]) return;
      (style as unknown as Record<string, string>)[field] = b.dataset.k!;
      mark(box, b.dataset.k!);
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
