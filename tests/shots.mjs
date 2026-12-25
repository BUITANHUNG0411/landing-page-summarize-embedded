// Screenshots the main pages at 360 px and 1440 px, light and dark, into screenshots/.
// Run with `npm run shots` (it builds first through `npm run qa`).
import { spawn } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import { firefox } from "@playwright/test";

const HOST = "127.0.0.1";
const PORT = 4321;
const BASE = `http://${HOST}:${PORT}`;
const OUT = "screenshots";

/** Pages to capture: [slug used in the file name, path]. */
const PAGES = [
  ["home", "/"],
  ["lesson-bai02", "/bai/bai02"],
  ["styleguide", "/styleguide"],
  ["404", "/404"],
];

const VIEWPORTS = [
  ["360", 360, 780],
  ["1440", 1440, 900],
];

const SCHEMES = ["light", "dark"];

async function waitForServer(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

const server = spawn(
  "npx",
  ["astro", "preview", "--host", HOST, "--port", String(PORT)],
  { stdio: "ignore" },
);

let browser;
try {
  await waitForServer(BASE);
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  browser = await firefox.launch();
  let count = 0;

  for (const scheme of SCHEMES) {
    for (const [vpName, width, height] of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width, height },
        colorScheme: scheme,
        reducedMotion: "no-preference",
      });
      const page = await context.newPage();

      for (const [name, path] of PAGES) {
        await page.goto(`${BASE}${path}`, { waitUntil: "load" });
        await page.screenshot({
          path: `${OUT}/${name}_${vpName}_${scheme}.png`,
          fullPage: true,
        });
        count += 1;
      }

      await context.close();
    }
  }

  console.log(`${count} screenshots written to ${OUT}/`);
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
