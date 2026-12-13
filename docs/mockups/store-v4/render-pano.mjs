// Renders pano.html's 6400x800 strip and cuts it into five 1280x800 store images in ./out.
//   node docs/mockups/store-v4/render-pano.mjs
import { mkdirSync } from "node:fs"; import { dirname, join, resolve } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core"; import { chromePath } from "../../../scripts/chrome-for-testing.mjs";
const here = dirname(fileURLToPath(import.meta.url)); const out = join(here, "out"); mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: await chromePath(resolve(here, "../../..")), headless: true, pipe: true });
const p = await b.newPage(); await p.setViewport({ width: 6600, height: 1000 });
await p.goto(pathToFileURL(join(here, "pano.html")).href, { waitUntil: "networkidle0" }); await p.evaluate(() => { document.body.classList.add("clean"); return document.fonts.ready; });
const el = await p.$("#pano"); const box = await el.boundingBox();
for (let n = 1; n <= 5; n++) await p.screenshot({ path: join(out, `pano-${n}.png`), clip: { x: box.x + (n - 1) * 1280, y: box.y, width: 1280, height: 800 } });
await el.screenshot({ path: join(out, "pano-all.png") }); await b.close(); console.log("ok");
