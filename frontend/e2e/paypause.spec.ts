import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const require = createRequire(import.meta.url);
const axeScript = require.resolve("axe-core/axe.min.js");

const response = {
  language: "en",
  entities: [],
  findings: [{
    id: "R01",
    severity: "critical",
    chain_link: "message",
    title: "Guaranteed or risk-free return language",
    explanation_en: "A high-risk pattern was found.",
    explanation_hi: "लाभ की गारंटी का दावा मिला।",
    what_to_check: "Compare details with official sources.",
  }],
  chain: {
    message: { status: "WARNING SIGNS", findings: ["R01"] },
    identity: { status: "UNKNOWN", findings: [] },
    platform: { status: "UNKNOWN", findings: [] },
    payment: { status: "UNKNOWN", findings: [] },
  },
  overall_level: "HIGH-RISK INDICATORS FOUND",
  points_breakdown: [{ rule: "R01", points: 3, severity: "critical" }],
  official_checks: [{ title: "SEBI intermediary search", url: "https://www.sebi.gov.in/" }],
  disclaimers: [
    "PayPause is a screening aid, not investment advice.",
    "Absence of warning signs does not establish offer status.",
  ],
  engine_version: "test",
  ml_signal: "ML signal: not loaded",
};

const rulesResponse = {
  rules: Array.from({ length: 18 }, (_, index) => ({
    id: `R${String(index + 1).padStart(2, "0")}`,
    title: `Rule ${index + 1}`,
    severity: "warning",
    chain_link: "message",
    status: "available",
  })),
};

test("sample analysis, chain, acknowledgement, screenshot, and report download", async ({ page }) => {
  await page.route("**/api/analyze", async (route) => {
    await route.fulfill({ json: response });
  });
  await page.goto("/");
  await page.getByLabel("Load sample").selectOption("1");
  await page.getByRole("button", { name: "Check the offer" }).click();
  await expect(page.getByText("The four-link chain")).toBeVisible();
  await expect(page.getByText("PAYMENT RECIPIENT", { exact: true })).toBeVisible();
  await page.getByLabel("I checked this").check();
  await expect(page.getByRole("heading", { name: "Items you marked as checked" })).toBeVisible();
  await expect(page.getByLabel("I checked this")).toBeChecked();
  mkdirSync(resolve("screenshots"), { recursive: true });
  await page.screenshot({ path: resolve("screenshots", "check-report.png"), fullPage: true });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Markdown" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("paypause-report.md");
});

test("switches all navigation and page copy to Hindi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Language" }).selectOption("hi");
  await expect(page.getByRole("button", { name: "जाँचें" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "वादे नहीं, प्रस्ताव की जाँच करें।" })).toBeVisible();
  await page.getByRole("button", { name: "यह कैसे काम करता है" }).click();
  await expect(page.getByRole("heading", { name: "चार कड़ियाँ, एक विराम।" })).toBeVisible();
});

test("benign sample is not presented as high risk", async ({ page }) => {
  await page.route("**/api/analyze", async (route) => {
    await route.fulfill({
      json: {
        ...response,
        findings: [],
        overall_level: "VERIFICATION REQUIRED",
        chain: {
          message: { status: "USER-CHECK NEEDED", findings: [] },
          identity: { status: "UNKNOWN", findings: [] },
          platform: { status: "UNKNOWN", findings: [] },
          payment: { status: "UNKNOWN", findings: [] },
        },
      },
    });
  });
  await page.goto("/");
  await page.getByLabel("Load sample").selectOption("0");
  await page.getByRole("button", { name: "Check the offer" }).click();
  await expect(page.getByText("VERIFICATION REQUIRED")).toBeVisible();
  await expect(page.getByText("HIGH-RISK INDICATORS FOUND")).toHaveCount(0);
});

test("evaluation page renders its empty state", async ({ page }) => {
  await page.route("**/api/eval-report", async (route) => {
    await route.fulfill({ json: { status: "empty" } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Evaluation" }).click();
  await expect(page.getByText("No evaluation report is available yet. Run the evaluation script to create one.")).toBeVisible();
});

test("axe reports no accessibility violations on every page", async ({ page }) => {
  await page.route("**/api/eval-report", async (route) => {
    await route.fulfill({ json: { status: "empty" } });
  });
  await page.route("**/api/rules", async (route) => {
    await route.fulfill({ json: rulesResponse });
  });
  await page.goto("/");
  await page.addScriptTag({ path: axeScript });
  const pages = [
    ["Check", "Check the offer, not the promise."],
    ["How it works", "Four links, one pause."],
    ["Evaluation", "Measured, not marketed."],
    ["Limits and Privacy", "Know what this tool cannot do."],
    ["If you lost money", "Act quickly and keep records."],
  ];
  for (const [label, heading] of pages) {
    if (label !== "Check") await page.getByRole("button", { name: label }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    const violations = await page.evaluate(async () => {
      const browserWindow = window as Window & {
        axe?: { run: (context: Document) => Promise<{ violations: { id: string }[] }> };
      };
      if (!browserWindow.axe) throw new Error("axe-core did not load");
      return (await browserWindow.axe.run(document)).violations.map((violation) => violation.id);
    });
    expect(violations, `${label} page`).toEqual([]);
  }
});
