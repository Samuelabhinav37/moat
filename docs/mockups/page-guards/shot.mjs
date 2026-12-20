// Renders the mockups at true size: node docs/mockups/page-guards/shot.mjs
import { join, resolve } from "node:path"; import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core"; import { chromePath } from "../../../scripts/chrome-for-testing.mjs";
const root = resolve("."); const here = join(root, "docs/mockups/page-guards");
const b = await puppeteer.launch({ executablePath: await chromePath(root), headless: true });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
for (const v of ["paste", "fullscreen"]) {
  await p.goto(`${pathToFileURL(join(here, "index.html"))}?v=${v}`);
  await p.screenshot({ path: join(root, ".cache/opt/phish-ui", `guard-${v}.png`) });
}
await b.close();
