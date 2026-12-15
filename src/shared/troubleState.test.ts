import { describe, expect, it } from "vitest";
import { addTrouble, blockedList, isSlow, MAX_TROUBLE_ENTRIES, readTroubleLog, type TroubleEntry } from "./troubleState";

const DAY = 86_400_000;
const entry = (patch: Partial<TroubleEntry>): TroubleEntry => ({ site: "a.com", signal: "pause", at: 100 * DAY, v: "1", blocked: [], ...patch });

describe("trouble log", () => {
  it("lists blocked hosts most blocked first", () => {
    expect(blockedList(new Map([["x.com", 1], ["y.com", 5], ["a.com", 1]]))).toEqual(["y.com", "a.com", "x.com"]);
  });

  it("merges the same moment and keeps the later step", () => {
    const log = addTrouble([entry({ signal: "fix", step: 1, blocked: ["x.com"] })], entry({ signal: "fix", step: 2, at: 100 * DAY + 5000, blocked: ["y.com"] }));
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ step: 2, blocked: ["x.com", "y.com"] });
  });

  it("keeps every closed pop-up, even seconds apart", () => {
    const pop = (at: number, popupHost: string) => entry({ signal: "popup-closed", at, popupHost });
    const log = addTrouble(addTrouble([pop(100 * DAY, "a.xyz")], pop(100 * DAY + 2000, "b.xyz")), pop(100 * DAY + 4000, "c.xyz"));
    expect(log.map((e) => e.popupHost)).toEqual(["a.xyz", "b.xyz", "c.xyz"]);
  });

  it("keeps different moments, drops old ones and caps the log", () => {
    const old = entry({ at: 80 * DAY });
    expect(addTrouble([old], entry({})).map((e) => e.at)).toEqual([100 * DAY]);
    let log: TroubleEntry[] = [];
    for (let i = 0; i < MAX_TROUBLE_ENTRIES + 5; i++) log = addTrouble(log, entry({ site: `s${i}.com`, at: 100 * DAY + i }));
    expect(log).toHaveLength(MAX_TROUBLE_ENTRIES);
    expect(log[0]!.site).toBe("s5.com");
  });

  it("reads back only well-formed entries", () => {
    expect(readTroubleLog([entry({}), { site: 1 }, null, entry({ signal: "nope" as never })])).toHaveLength(1);
    expect(readTroubleLog("x")).toEqual([]);
  });

  it("calls a load slow at over twice the site's median, with 3 visits", () => {
    expect(isSlow(5000, [1000, 1200])).toBe(false);
    expect(isSlow(5000, [1000, 1200, 1100])).toBe(true);
    expect(isSlow(1500, [600, 700, 650])).toBe(false);
  });
});
