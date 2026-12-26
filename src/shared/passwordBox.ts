/** A plain text box that asks for a password: free site builders refuse real password
 * boxes, so fakes use these, some spelled "Passvvord" to slip past the builder. */
export function asksForPassword(box: HTMLInputElement): boolean {
  if (box.type !== "text") return false;
  return /pass?\s?(w|vv|uu)[o0]r?d/i.test([box.placeholder, box.getAttribute("aria-label"), box.name, ...Array.from(box.labels ?? [], (l) => l.textContent)].join(" "));
}
