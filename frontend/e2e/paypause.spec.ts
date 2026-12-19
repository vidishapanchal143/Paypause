import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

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
    evidence: [],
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
  await page.route("**/api/rules", async (route) => {
    await route.fulfill({ json: rulesResponse });
  });
  await page.goto("/");
  await page.getByRole("combobox", { name: "Language" }).selectOption("hi");
  await expect(page.getByRole("button", { name: "जाँचें", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "वादे नहीं, प्रस्ताव की जाँच करें।" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: /निवेश संदेश/ })).toBeVisible();
  await page.getByRole("button", { name: "यह कैसे काम करता है" }).click();
  await expect(page.getByRole("heading", { name: "चार कड़ियाँ, एक विराम।" })).toBeVisible();
  await expect(page.getByText(/संदेश, बताई गई पहचान, प्लेटफ़ॉर्म/)).toBeVisible();
  await page.getByRole("button", { name: "मूल्यांकन" }).click();
  await expect(page.getByRole("heading", { name: "मापा गया, प्रचार नहीं।" })).toBeVisible();
  await expect(page.getByText("सिंथेटिक / स्वयं-लिखित / देखा गया विकास सेट, वास्तविक दुनिया का प्रदर्शन नहीं")).toBeVisible();
  await page.getByRole("button", { name: "सीमाएँ और गोपनीयता" }).click();
  await expect(page.getByRole("heading", { name: "जानें कि यह टूल क्या नहीं कर सकता।" })).toBeVisible();
  await expect(page.getByText(/यह पंजीकरण या प्रस्ताव की पुष्टि/)).toBeVisible();
  await page.getByRole("button", { name: "पैसे खो गए हों तो" }).click();
  await expect(page.getByRole("heading", { name: "जल्दी कदम उठाएँ और रिकॉर्ड रखें।" })).toBeVisible();
  await expect(page.getByText(/अपने बैंक या भुगतान प्रदाता से संपर्क करें/)).toBeVisible();
});

test("benign sample is not presented as high risk", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Load sample").selectOption("0");
  await page.getByRole("button", { name: "Check the offer" }).click();
  await expect(page.getByText("NO OBVIOUS INDICATORS FOUND")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("HIGH-RISK INDICATORS FOUND")).toHaveCount(0);
  await expect(page.getByText("A missing warning sign does not establish the offer's status.")).toBeVisible();
});

test("evaluation page renders its empty state", async ({ page }) => {
  await page.route("**/api/eval-report", async (route) => {
    await route.fulfill({ json: { status: "empty" } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Evaluation" }).click();
  await expect(page.getByText("No evaluation report is available yet. Run the evaluation script to create one.")).toBeVisible();
  await expect(page.getByText("Independent blind test: not yet run")).toBeVisible();
});

test("reduced-motion preference disables page entrance motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const animationName = await page.locator(".page").evaluate((element) => getComputedStyle(element).animationName);
  expect(animationName).toBe("none");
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

test("visual QA matrix has no overflow or console errors and captures screenshots", { timeout: 120000 }, async ({ page }, testInfo) => {
  await page.route("**/api/eval-report", async (route) => {
    await route.fulfill({ json: { status: "empty" } });
  });
  await page.route("**/api/rules", async (route) => {
    await route.fulfill({ json: rulesResponse });
  });

  const output = testInfo.outputPath("visual");
  mkdirSync(output, { recursive: true });
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
    for (const theme of ["dark", "light"] as const) {
      const consoleErrors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") consoleErrors.push(message.text());
      });
      await page.goto("/");
      if (theme === "light") {
        await page.getByRole("switch", { name: "Switch to light mode" }).click();
      }

      const pages = [
        ["Check", "Check the offer, not the promise."],
        ["How it works", "Four links, one pause."],
        ["Evaluation", "Measured, not marketed."],
        ["Limits and Privacy", "Know what this tool cannot do."],
        ["If you lost money", "Act quickly and keep records."],
      ];
      for (const [label, heading] of pages) {
        if (width <= 900 && label !== "Check") {
          await page.getByRole("button", { name: "Open navigation" }).click();
        }
        if (label !== "Check") await page.getByRole("button", { name: label }).click();
        await expect(page.getByRole("heading", { name: heading })).toBeVisible();
        const overflow = await page.evaluate(() => {
          const clientWidth = document.documentElement.clientWidth;
          const offenders = Array.from(document.querySelectorAll<HTMLElement>("*"))
            .map((element) => ({
              tag: element.tagName,
              className: element.className,
              left: element.getBoundingClientRect().left,
              right: element.getBoundingClientRect().right,
              width: element.getBoundingClientRect().width,
            }))
            .filter((element) => element.right > clientWidth + 1 || element.left < -1)
            .sort((left, right) => right.right - left.right)
            .slice(0, 5);
          return {
            hasOverflow: document.documentElement.scrollWidth > clientWidth,
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth,
            offenders,
          };
        });
        expect(overflow.hasOverflow, `${label} ${theme} ${width}px horizontal overflow: ${JSON.stringify(overflow)}`).toBe(false);
        const axe = await new AxeBuilder({ page }).analyze();
        expect(
          axe.violations.map((violation) => ({
            id: violation.id,
            nodes: violation.nodes.map((node) => ({ target: node.target, html: node.html })),
          })),
          `${label} ${theme} ${width}px axe violations`,
        ).toEqual([]);
        await page.screenshot({
          path: resolve(output, `${theme}-${width}-${label.toLowerCase().replaceAll(" ", "-")}.png`),
          fullPage: true,
        });
      }
      expect(consoleErrors, `${theme} ${width}px console errors`).toEqual([]);
      page.removeAllListeners("console");
    }
  }
});
