// Renders index.html's 6400x800 strip and cuts it into the five 1280x800 store screenshots in store-assets/.
//   node store-assets/source/render.mjs
import { dirname, join, resolve } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core"; import { chromePath } from "../../scripts/chrome-for-testing.mjs";
const here = dirname(fileURLToPath(import.meta.url)); const out = resolve(here, "..");
const NAMES = ["1-read", "2-youtube", "3-popups", "4-tracking", "5-scams"];
const b = await puppeteer.launch({ executablePath: await chromePath(resolve(here, "../..")), headless: true, pipe: true });
const p = await b.newPage(); await p.setViewport({ width: 6600, height: 1000 });
await p.goto(pathToFileURL(join(here, "index.html")).href, { waitUntil: "networkidle0" }); await p.evaluate(() => { document.body.classList.add("clean"); return document.fonts.ready; });
const box = await (await p.$("#pano")).boundingBox();
for (const [i, name] of NAMES.entries()) await p.screenshot({ path: join(out, `${name}.png`), clip: { x: box.x + i * 1280, y: box.y, width: 1280, height: 800 } });
await b.close(); console.log("wrote", NAMES.map((n) => `${n}.png`).join(", "));
