import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const baseUrl = (process.env.PCELL_BASE_URL || "https://gcelltherapy.ir").replace(/\/+$/, "");
const viewports = [
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
];
const routes = [
  { path: "/fa", lang: "fa" },
  { path: "/fa/intelligence", lang: "fa" },
  { path: "/fa/pipeline", lang: "fa" },
  { path: "/fa/events", lang: "fa" },
  { path: "/fa/opportunities", lang: "fa" },
  { path: "/fa/editorial/scientists", lang: "fa" },
  { path: "/en", lang: "en" },
];
const failures = [];
const report = [];
await mkdir("artifacts/mobile-qa", { recursive: true });
const browser = await chromium.launch({ headless: true });

async function openWithRetry(page, url) {
  let lastError;
  for (let attempt = 1; attempt <= 12; attempt++) {
    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
      if (response && response.status() >= 200 && response.status() < 400) return response;
      lastError = new Error(`HTTP ${response?.status() ?? "no response"} for ${url}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
  throw lastError || new Error(`Could not open ${url}`);
}

try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    for (const route of routes) {
      const url = baseUrl + route.path;
      try {
        const response = await openWithRetry(page, url);
        await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => undefined);
        const metrics = await page.evaluate(() => ({
          title: document.title,
          lang: document.documentElement.lang,
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          height: document.documentElement.scrollHeight,
          dcl: performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd ?? null,
        }));
        assert.equal(response.status(), 200, `${url}: expected HTTP 200`);
        assert.ok(metrics.lang.toLowerCase().startsWith(route.lang), `${url}: wrong HTML lang ${metrics.lang}`);
        assert.ok(metrics.documentWidth <= viewport.width + 1,
          `${url} at ${viewport.width}px: horizontal overflow ${metrics.documentWidth}px`);
        assert.ok(metrics.title.trim().length > 0, `${url}: missing document title`);

        await page.addScriptTag({ path: axePath });
        const axe = await page.evaluate(async () => {
          const result = await window.axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
          });
          return {
            critical: result.violations.filter(x => x.impact === "critical").length,
            serious: result.violations.filter(x => x.impact === "serious").length,
            total: result.violations.length,
            examples: result.violations.slice(0, 8).map(x => ({ id: x.id, impact: x.impact, description: x.description })),
          };
        });
        assert.equal(axe.critical, 0, `${url}: critical accessibility violations: ${JSON.stringify(axe.examples)}`);

        const slug = route.path.replaceAll("/", "_").replace(/^_/, "") || "home";
        await page.screenshot({
          path: `artifacts/mobile-qa/${viewport.width}-${slug}.png`,
          fullPage: true,
        });
        report.push({ viewport: viewport.width, path: route.path, status: response.status(), ...metrics, accessibility: axe, pageErrors: [...pageErrors] });
        if (pageErrors.length) failures.push(`${url}: browser page errors: ${pageErrors.join(" | ")}`);
      } catch (error) {
        failures.push(`${viewport.width}px ${route.path}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    await page.close();
  }

  for (const path of ["/robots.txt", "/sitemap.xml"]) {
    const response = await fetch(baseUrl + path);
    assert.equal(response.status, 200, `${path}: expected HTTP 200`);
    const body = await response.text();
    if (path === "/robots.txt") assert.match(body, /sitemap:/i);
    if (path === "/sitemap.xml") assert.doesNotMatch(body, /<loc>[^<]*\/api\//i);
    report.push({ path, status: response.status });
  }

  for (const headers of [{}, { "x-pcell-editorial-role": "admin" }]) {
    const response = await fetch(baseUrl + "/api/editorial/scientists", { headers });
    assert.equal(response.status, 403, "Scientist moderation API must reject missing or spoofed role authentication");
  }
} catch (error) {
  failures.push(error instanceof Error ? error.stack || error.message : String(error));
} finally {
  await browser.close();
  const { writeFile } = await import("node:fs/promises");
  await writeFile("artifacts/mobile-qa/report.json", JSON.stringify({ baseUrl, viewports, report, failures }, null, 2));
}

console.log(JSON.stringify({ baseUrl, checks: report.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
