import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { analysisFixture, isHighRiskSample } from "./analysis.fixture";

const outputDirectory = resolve(process.cwd(), "..", "docs", "design_options", "3d");
const viewports = [
  { name: "1920x1080", width: 1920, height: 1080, mobile: false },
  { name: "390x844", width: 390, height: 844, mobile: true },
];

async function capture(page: Page, name: string, fullPage = false) {
  await page.screenshot({ path: resolve(outputDirectory, `${name}.png`), fullPage });
}

async function expectAxeClean(page: Page, state: string) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => violation.id), `${state} axe violations`).toEqual([]);
}

for (const viewport of viewports) {
  test(`captures the 3D hero, chain states, and 2D fallback at ${viewport.name}`, { timeout: 300_000 }, async ({ page }) => {
    mkdirSync(outputDirectory, { recursive: true });
    await page.route("**/api/analyze", async (route) => {
      const request = route.request().postDataJSON() as { message?: string };
      await route.fulfill({ json: analysisFixture(isHighRiskSample(request.message ?? "")) });
    });

    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await page.evaluate(() => localStorage.removeItem("paypause-reduce-effects"));
    await page.reload();
    await expect(page.getByRole("textbox", { name: /Investment message/ })).toBeVisible();
    const hero = page.getByTestId("scene-host-hero");
    await expect.poll(() => hero.getAttribute("data-renderer"), { timeout: 8_000 }).toMatch(/^(webgl|svg)$/);
    if (viewport.mobile) await expect(hero).toHaveAttribute("data-renderer", "svg");
    await page.waitForTimeout(1_400);
    await capture(page, `hero-${viewport.name}`);
    await page.evaluate(() => {
      const form = document.querySelector(".layout form");
      if (form) window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 160);
    });
    await capture(page, `check-empty-${viewport.name}`);

    await page.getByLabel("Load sample").selectOption("1");
    await page.getByRole("button", { name: "Check the offer" }).click();
    await expect(page.getByText("HIGH-RISK INDICATORS FOUND", { exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("scene-host-result")).toBeVisible();
    await expectAxeClean(page, `scam ${viewport.name}`);
    await page.evaluate((mobile) => {
      const target = document.querySelector(mobile ? ".chain-scene-frame" : ".result");
      const offset = mobile ? 120 : 160;
      if (target) window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - offset);
    }, viewport.mobile);
    await page.waitForTimeout(1_400);
    await capture(page, `scam-result-${viewport.name}`);

    await page.getByRole("button", { name: "Clear all" }).click();
    await page.getByLabel("Load sample").selectOption("0");
    await page.getByRole("button", { name: "Check the offer" }).click();
    await expect(page.getByText("NO OBVIOUS INDICATORS FOUND", { exact: true })).toBeVisible({ timeout: 30_000 });
    await expectAxeClean(page, `benign ${viewport.name}`);
    await page.evaluate((mobile) => {
      const target = document.querySelector(mobile ? ".chain-scene-frame" : ".result");
      const offset = mobile ? 120 : 160;
      if (target) window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - offset);
    }, viewport.mobile);
    await page.waitForTimeout(1_400);
    await capture(page, `benign-result-${viewport.name}`);

    await page.getByRole("button", { name: "Clear all" }).click();
    const reduceButton = page.getByRole("button", { name: "Reduce effects" });
    if (await reduceButton.count()) await reduceButton.click();
    await expect(page.getByTestId("scene-host-hero")).toHaveAttribute("data-renderer", "svg");
    expect(await page.evaluate(() => localStorage.getItem("paypause-reduce-effects"))).toBe("true");
    await page.reload();
    await expect(page.getByRole("button", { name: "Restore effects" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("scene-host-hero")).toHaveAttribute("data-renderer", "svg");
    await page.waitForTimeout(1_400);
    await capture(page, `fallback-2D-${viewport.name}`);
  });
}
