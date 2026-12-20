// Renders the mockups at true size: node docs/mockups/phish-warning/shot.mjs
import { join, resolve } from "node:path"; import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core"; import { chromePath } from "../../../scripts/chrome-for-testing.mjs";
const root = resolve("."); const here = join(root, "docs/mockups/phish-warning");
const b = await puppeteer.launch({ executablePath: await chromePath(root), headless: true });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
for (const v of ["a", "b", "c"]) for (const theme of ["light", "dark"]) {
  await p.goto(`${pathToFileURL(join(here, "index.html"))}?v=${v}&theme=${theme}`);
  await p.screenshot({ path: join(root, ".cache/opt/phish-ui", `mock-${v}-${theme}.png`) });
}
await b.close();
// Card wording options
const b2 = await puppeteer.launch({ executablePath: await chromePath(root), headless: true });
const p2 = await b2.newPage(); await p2.setViewport({ width: 1280, height: 800 });
for (const copy of [1, 2, 3]) {
  await p2.goto(`${pathToFileURL(join(here, "index.html"))}?v=c&copy=${copy}`);
  await p2.screenshot({ path: join(root, ".cache/opt/phish-ui", `mock-c-copy${copy}.png`), clip: { x: 340, y: 250, width: 600, height: 380 } });
}
await b2.close();
