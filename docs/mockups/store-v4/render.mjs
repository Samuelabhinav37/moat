// Renders each frame of index.html to an exact-size PNG in ./out.
//   node docs/mockups/store-v4/render.mjs
import { mkdirSync } from "node:fs"; import { dirname, join, resolve } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core"; import { chromePath } from "../../../scripts/chrome-for-testing.mjs";
const here = dirname(fileURLToPath(import.meta.url)); const out = join(here, "out"); mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: await chromePath(resolve(here, "../../..")), headless: true, pipe: true });
const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1000 });
await p.goto(pathToFileURL(join(here, "index.html")).href, { waitUntil: "networkidle0" }); await p.evaluate(() => document.fonts.ready);
for (const id of [1, 2, 3, 4, 5].flatMap((n) => [`f${n}-grey`, `f${n}-black`])) { await (await p.$(`#${id}`)).screenshot({ path: join(out, `${id}.png`) }); console.log(id); }
await b.close();
