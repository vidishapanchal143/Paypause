import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { analysisFixture, isHighRiskSample } from "./analysis.fixture";

const outputDirectory = resolve(process.cwd(), "..", "docs", "screenshots");
const viewports = [
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "mobile-390x844", width: 390, height: 844 },
];

async function openNavigation(page: Page, name: string, mobile: boolean) {
  if (mobile) {
    await page.getByRole("button", { name: "Open navigation" }).click();
  }
  await page.getByRole("button", { name, exact: true }).click();
}

test("captures synthetic page screenshots for desktop and mobile", async ({ page }) => {
  test.setTimeout(300_000);
  mkdirSync(outputDirectory, { recursive: true });
  await page.route("**/api/analyze", async (route) => {
    const request = route.request().postDataJSON() as { message?: string };
    await route.fulfill({ json: analysisFixture(isHighRiskSample(request.message ?? "")) });
  });
  await page.route("**/api/eval-report", async (route) => {
    await route.fulfill({ json: { status: "empty" } });
  });

  for (const viewport of viewports) {
    const mobile = viewport.width < 900;
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    await page.goto("/");
    await page.getByLabel("Load sample").selectOption("1");
    await page.getByRole("button", { name: "Check the offer" }).click();
    await expect(page.getByRole("button", { name: "Check the offer" })).toBeEnabled({ timeout: 30_000 });
    await expect(page.getByText("HIGH-RISK INDICATORS FOUND", { exact: true })).toBeVisible();
    await page.getByText("HIGH-RISK INDICATORS FOUND", { exact: true }).last().scrollIntoViewIfNeeded();
    await page.screenshot({
      path: resolve(outputDirectory, `check-scam-${viewport.name}.png`),
    });

    await page.getByText("The four-link chain").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: resolve(outputDirectory, `chain-view-${viewport.name}.png`),
    });

    await page.goto("/");
    await page.getByLabel("Load sample").selectOption("0");
    await page.getByRole("button", { name: "Check the offer" }).click();
    await expect(page.getByRole("button", { name: "Check the offer" })).toBeEnabled({ timeout: 30_000 });
    await expect(page.getByText("NO OBVIOUS INDICATORS FOUND", { exact: true })).toBeVisible();
    await page.getByText("NO OBVIOUS INDICATORS FOUND", { exact: true }).last().scrollIntoViewIfNeeded();
    await page.screenshot({
      path: resolve(outputDirectory, `check-benign-${viewport.name}.png`),
    });

    await page.goto("/");
    await openNavigation(page, "Evaluation", mobile);
    await expect(page.getByText("Independent blind test: not yet run")).toBeVisible();
    await page.screenshot({
      path: resolve(outputDirectory, `evaluation-${viewport.name}.png`),
    });

    await page.goto("/");
    await openNavigation(page, "How it works", mobile);
    await expect(page.getByRole("heading", { name: "Four links, one pause." })).toBeVisible();
    await page.screenshot({
      path: resolve(outputDirectory, `how-it-works-${viewport.name}.png`),
    });

    await page.goto("/");
    await openNavigation(page, "If you lost money", mobile);
    await expect(page.getByRole("heading", { name: "Act quickly and keep records." })).toBeVisible();
    await page.screenshot({
      path: resolve(outputDirectory, `if-you-lost-money-${viewport.name}.png`),
    });

    await page.goto("/");
    await page.getByRole("combobox", { name: "Language" }).selectOption("hi");
    await page.getByLabel("उदाहरण लोड करें").selectOption("2");
    await page.getByRole("button", { name: "प्रस्ताव जाँचें" }).click();
    await expect(page.getByRole("button", { name: "प्रस्ताव जाँचें" })).toBeEnabled({ timeout: 30_000 });
    await expect(page.getByRole("heading", { name: "वादे नहीं, प्रस्ताव की जाँच करें।" })).toBeVisible();
    await page.getByRole("heading", { name: "वादे नहीं, प्रस्ताव की जाँच करें।" }).scrollIntoViewIfNeeded();
    await page.screenshot({
      path: resolve(outputDirectory, `hindi-view-${viewport.name}.png`),
    });
  }
});
