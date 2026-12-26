// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { feedAdHideCss, findAdContainer, isAdLabel } from "./feedAdLabel";

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("isAdLabel", () => {
  it("matches the exact label, case-insensitively", () => {
    expect(isAdLabel("Sponsored")).toBe(true);
    expect(isAdLabel("sponsored")).toBe(true);
    expect(isAdLabel("AD")).toBe(true);
    expect(isAdLabel("Promoted")).toBe(true);
  });

  it("leaves creators' paid-partnership posts alone", () => {
    expect(isAdLabel("Paid partnership")).toBe(false);
    expect(isAdLabel("Paid partnership with nike")).toBe(false);
  });

  it("tolerates surrounding whitespace", () => {
    expect(isAdLabel("  Sponsored  \n")).toBe(true);
  });

  it("matches a label sharing a text node with adjacent metadata", () => {
    // Instagram renders a post header as one text node, e.g. "Sponsored ·
    // 2h" for an ad the same way an organic post's is "username · 2h".
    expect(isAdLabel("Sponsored · 2h")).toBe(true);
    expect(isAdLabel("2h · Sponsored")).toBe(true);
    expect(isAdLabel("Promoted | Acme Corp")).toBe(true);
    expect(isAdLabel("Acme Corp - Promoted")).toBe(true);
  });

  it("does not match a label embedded in a longer sentence", () => {
    expect(isAdLabel("This post is sponsored by nobody")).toBe(false);
    expect(isAdLabel("Ad-free experience")).toBe(false);
  });

  it("does not match unrelated text, including a segment that merely contains a hyphen", () => {
    expect(isAdLabel("2h ago")).toBe(false);
    expect(isAdLabel("")).toBe(false);
    expect(isAdLabel("well-advised")).toBe(false);
  });
});

describe("findAdContainer", () => {
  it("finds the enclosing article for an Instagram-style post", () => {
    document.body.innerHTML = `
      <article>
        <header><span id="label">Sponsored</span></header>
        <div>post body</div>
      </article>
    `;
    const label = document.getElementById("label")!;
    expect(findAdContainer(label)?.tagName).toBe("ARTICLE");
  });

  it("finds an enclosing YouTube renderer tag", () => {
    document.body.innerHTML = `
      <ytd-rich-item-renderer>
        <span id="label">Ad</span>
      </ytd-rich-item-renderer>
    `;
    const label = document.getElementById("label")!;
    expect(findAdContainer(label)?.tagName.toLowerCase()).toBe("ytd-rich-item-renderer");
  });

  it("finds an enclosing LinkedIn post via role=listitem (its actual current wrapper)", () => {
    document.body.innerHTML = `
      <div role="listitem">
        <div><span id="label">Promoted</span></div>
      </div>
    `;
    const label = document.getElementById("label")!;
    expect(findAdContainer(label)?.getAttribute("role")).toBe("listitem");
  });

  it("finds an enclosing LinkedIn post via data-urn", () => {
    document.body.innerHTML = `
      <div data-urn="urn:li:activity:123">
        <span id="label">Promoted</span>
      </div>
    `;
    const label = document.getElementById("label")!;
    expect(findAdContainer(label)?.getAttribute("data-urn")).toBe("urn:li:activity:123");
  });

  it("finds a Reddit promoted post and a Facebook feed post", () => {
    document.body.innerHTML = `<shreddit-ad-post><span id="r">Promoted</span></shreddit-ad-post>
      <div aria-posinset="3"><div><span id="f">Sponsored</span></div></div>`;
    expect(findAdContainer(document.getElementById("r")!)?.tagName.toLowerCase()).toBe("shreddit-ad-post");
    expect(findAdContainer(document.getElementById("f")!)?.getAttribute("aria-posinset")).toBe("3");
  });

  it("returns null when no known container ancestor exists", () => {
    document.body.innerHTML = `<div><span id="label">Sponsored</span></div>`;
    const label = document.getElementById("label")!;
    expect(findAdContainer(label)).toBeNull();
  });
});

describe("feedAdHideCss", () => {
  it("keeps a hidden Instagram post in the layout, and removes other cards", () => {
    document.body.innerHTML = `<style>${feedAdHideCss("x")}</style><article class="x"></article><div class="x"></div><article></article>`;
    const [hidden, organic] = [...document.querySelectorAll("article")].map((el) => getComputedStyle(el));
    expect([hidden!.display, hidden!.height, hidden!.visibility]).toEqual(["block", "200px", "hidden"]);
    expect(getComputedStyle(document.querySelector("div.x")!).display).toBe("none");
    expect(organic!.visibility).toBe("visible");
  });
  it("hides an Instagram ad by its ad link, before any script marks it", () => {
    document.body.innerHTML = `<style>${feedAdHideCss("x")}</style><article><a href="https://www.facebook.com/ads/about/?x=1">Ad</a></article><article><a href="https://www.instagram.com/friend/">friend</a></article>`;
    expect([...document.querySelectorAll("article")].map((el) => getComputedStyle(el).height)).toEqual(["200px", "auto"]);
  });
});
