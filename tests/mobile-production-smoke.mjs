import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const baseUrl = (process.env.PCELL_BASE_URL || "https://gcelltherapy.ir").replace(/\/+$/, "");
const fetchOptions = { redirect: "manual" };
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
  { path: "/en", lang: "en" },
];
const failures = [];
const warnings = [];
const report = [];
await mkdir("artifacts/mobile-qa", { recursive: true });
const browser = await chromium.launch({ headless: true });

async function fetchWithRetry(url, options = {}) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(url, {
        ...fetchOptions,
        ...options,
        signal: AbortSignal.timeout(10000),
      });
      // Auth/config responses are deterministic and should be asserted as-is.
      if ([401, 403, 404, 503].includes(response.status)) return response;
      if (response.status >= 500 && attempt < 2) {
        lastError = new Error(`HTTP ${response.status} for ${url}`);
      } else {
        return response;
      }
    } catch (error) {
      lastError = error;
    }
    if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 2000));
  }
  throw lastError || new Error(`Could not fetch ${url}`);
}

async function openWithRetry(page, url) {
  let lastError;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
      if (response && response.status() >= 200 && response.status() < 400) return response;
      lastError = new Error(`HTTP ${response?.status() ?? "no response"} for ${url}`);
      // Authentication and route errors are deterministic; retrying them only
      // wastes CI time and can hide a protected page in a public-page test.
      if (response && [401, 403, 404].includes(response.status())) throw lastError;
    } catch (error) {
      lastError = error;
      if (error instanceof Error && /HTTP (401|403|404) /.test(error.message)) throw error;
    }
    if (attempt < 5) await new Promise(resolve => setTimeout(resolve, Math.min(1500 * attempt, 6000)));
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
        console.log(`[mobile-qa] ${viewport.width}px ${route.path}`);
        const response = await openWithRetry(page, url);
        // Next.js server components may stream after DOMContentLoaded while
        // database-backed pages are rendering. Do not screenshot a blank shell.
        await page.locator("main h1").first().waitFor({ state: "visible", timeout: 12000 });
        await page.waitForTimeout(250);
        const metrics = await page.evaluate(() => ({
          title: document.title,
          lang: document.documentElement.lang,
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          height: document.documentElement.scrollHeight,
          dcl: performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd ?? null,
          overflowingElements: [...document.querySelectorAll("body *")].map(el => {
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return {
              tag: el.tagName.toLowerCase(),
              id: el.id || "",
              className: typeof el.className === "string" ? el.className.slice(0, 160) : "",
              left: Math.round(rect.left),
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              scrollWidth: el.scrollWidth,
              clientWidth: el.clientWidth,
              overflowX: style.overflowX,
              text: (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 90),
            };
          }).filter(el => el.right > window.innerWidth + 2 || el.left < -2 || el.width > window.innerWidth + 2)
            .sort((a, b) => b.right - a.right).slice(0, 20),
        }));
        const slug = route.path.replaceAll("/", "_").replace(/^_/, "") || "home";
        await page.screenshot({
          path: `artifacts/mobile-qa/${viewport.width}-${slug}.png`,
          fullPage: false,
        });
        const reportEntry = { viewport: viewport.width, path: route.path, status: response.status(), ...metrics, pageErrors: [...pageErrors] };
        report.push(reportEntry);
        if (metrics.documentWidth > viewport.width + 1) {
          console.error("[PCELL_OVERFLOW]", JSON.stringify({ viewport: viewport.width, path: route.path, documentWidth: metrics.documentWidth, overflowingElements: metrics.overflowingElements }));
        }
        assert.equal(response.status(), 200, `${url}: expected HTTP 200`);
        assert.ok(metrics.lang.toLowerCase().startsWith(route.lang), `${url}: wrong HTML lang ${metrics.lang}`);
        assert.ok(metrics.documentWidth <= viewport.width + 1,
          `${url} at ${viewport.width}px: horizontal overflow ${metrics.documentWidth}px`);
        assert.ok(metrics.title.trim().length > 0, `${url}: missing document title`);

        const shouldRunAxe = viewport.width === 390 ||
          (viewport.width === 768 && ["/fa", "/fa/events", "/fa/opportunities"].includes(route.path));
        if (shouldRunAxe) {
          await page.addScriptTag({ path: axePath });
          const axe = await page.evaluate(async () => {
          const result = await window.axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
          });
          return {
            critical: result.violations.filter(x => x.impact === "critical").length,
            serious: result.violations.filter(x => x.impact === "serious").length,
            total: result.violations.length,
            examples: result.violations.slice(0, 8).map(x => ({ id: x.id, impact: x.impact, description: x.description, nodes: x.nodes.slice(0, 3).map(n => ({ target: n.target, html: n.html.slice(0, 280), failureSummary: n.failureSummary })) })),
          };
        });
        assert.equal(axe.critical, 0, `${url}: critical accessibility violations: ${JSON.stringify(axe.examples)}`);
        assert.equal(axe.serious, 0, `${url}: serious accessibility violations: ${JSON.stringify(axe.examples)}`);

          reportEntry.accessibility = axe;
        }
        if (pageErrors.length) failures.push(`${url}: browser page errors: ${pageErrors.join(" | ")}`);
      } catch (error) {
        failures.push(`${viewport.width}px ${route.path}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    await page.close();
  }

  for (const path of ["/robots.txt", "/sitemap.xml"]) {
    const response = await fetchWithRetry(baseUrl + path);
    assert.equal(response.status, 200, `${path}: expected HTTP 200`);
    const body = await response.text();
    if (path === "/robots.txt") assert.match(body, /sitemap:/i);
    if (path === "/sitemap.xml") assert.doesNotMatch(body, /<loc>[^<]*\/api\//i);
    report.push({ path, status: response.status });
  }

  // Editorial pages and APIs are intentionally private behind proxy.ts Basic Auth.
  // Public-page viewport checks must not expect those routes to return 200.
  if (process.env.PCELL_SKIP_PRIVATE_AUTH_CHECKS === "1") {
    console.log("[mobile-qa] Private-route authentication checks are covered by the production-domain job; skipping them on the Render mirror.");
  } else {
    const protectedPaths = [
      "/fa/editorial",
      "/fa/editorial/scientists",
      "/fa/editorial/events",
      "/fa/editorial/scientific-qa",
      "/api/editorial",
      "/api/editorial/scientists",
      "/api/editorial/events",
      "/api/editorial/event-sessions?event_id=1",
      "/api/editorial/scientific-questions",
      "/api/editorial/collaborations",
      "/api/entity-aliases",
      "/api/newsletter/campaigns",
    ];
    for (const path of protectedPaths) {
      for (const headers of [{}, { "x-pcell-editorial-role": "admin", "x-pcell-editorial-actor": "spoofed" }]) {
        const response = await fetchWithRetry(baseUrl + path, { headers });
        if (response.status === 401) {
          assert.match(response.headers.get("www-authenticate") || "", /Basic/i,
            `${path}: missing Basic Auth challenge`);
        } else if (response.status === 503) {
          const body = await response.text();
          assert.match(body, /Editorial access (?:is not configured|configuration is invalid)/i,
            `${path}: 503 must be an explicit fail-closed editorial configuration response`);
          warnings.push(`${path}: editorial Basic Auth is fail-closed but not configured (503); set PCELL_EDITORIAL_USERS or legacy PCELL_EDITORIAL_USER/PCELL_EDITORIAL_PASSWORD in Vercel Production.`);
        } else {
          assert.fail(`${path}: expected 401 with Basic challenge or explicit fail-closed 503, received ${response.status}`);
        }
      }
    }
    const opportunityReview = await fetchWithRetry(baseUrl + "/api/opportunities/review", {
      headers: { "x-pcell-editorial-role": "admin", "x-pcell-editorial-actor": "spoofed" },
    });
    if (opportunityReview.status === 503) {
      const body = await opportunityReview.json();
      assert.match(body.error || "", /not configured/i,
        "Opportunity review 503 must explicitly identify missing token configuration");
      warnings.push("/api/opportunities/review: Bearer review token is not configured; set PCELL_OPPORTUNITY_REVIEW_TOKEN in Vercel Production.");
    } else {
      assert.equal(opportunityReview.status, 401,
        "Opportunity review API must reject role-header spoofing without its Bearer token");
    }
  }
} catch (error) {
  failures.push(error instanceof Error ? error.stack || error.message : String(error));
} finally {
  await browser.close();
  const { writeFile } = await import("node:fs/promises");
  await writeFile("artifacts/mobile-qa/report.json", JSON.stringify({ baseUrl, viewports, report, warnings, failures }, null, 2));
}

console.log(JSON.stringify({ baseUrl, checks: report.length, warnings, failures }, null, 2));
if (failures.length) process.exitCode = 1;
