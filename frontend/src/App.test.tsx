import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import i18n from "./i18n";
import evalReport from "../../reports/eval.json";

beforeEach(async () => {
  await i18n.changeLanguage("en");
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const pages = [
  ["Check", "Check the offer, not the promise."],
  ["How it works", "Four links, one pause."],
  ["Evaluation", "Measured, not marketed."],
  ["Limits and Privacy", "Know what this tool cannot do."],
  ["If you lost money", "Act quickly and keep records."],
] as const;

describe("PayPause pages", () => {
  it.each(pages)("renders the %s page", async (label, heading) => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => label === "How it works" ? { rules: [] } : { status: "empty" },
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: label }));
    expect(await screen.findByRole("heading", { name: heading })).toBeTruthy();
    if (label === "Evaluation") {
      expect(await screen.findByText(/No evaluation report is available yet/)).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledWith("/api/eval-report");
    }
  });

  it.each(pages)("has no axe violations on %s", async (label) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "empty" }),
    }));
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: label }));
    await waitFor(async () => {
      const results = await axe.run(container, {
        rules: { "color-contrast": { enabled: false } },
      });
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  it("renders metrics loaded from the evaluation report endpoint", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => evalReport,
    }));
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Evaluation" }));
    const metric = evalReport.operating_points.high_risk_only.handwritten_seen_dev.rules_only;
    expect(await screen.findAllByText(metric.f1.toFixed(3))).not.toHaveLength(0);
    expect(screen.getByText(/seen hand-written development records/)).toBeTruthy();
    expect(screen.getByText(/Data provenance/)).toBeTruthy();
    expect(screen.getByText(/Misclassified examples/)).toBeTruthy();
    expect(screen.getAllByText(/F1 difference/)).toHaveLength(
      Object.keys(evalReport.hybrid_vs_rules).length,
    );
  }, 10000);

  it("switches the complete navigation and check form to Hindi", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "empty" }),
    }));
    render(<App />);
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "hi" } });
    expect(screen.getByRole("button", { name: "जाँचें" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "वादे नहीं, प्रस्ताव की जाँच करें।" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: /निवेश संदेश/ })).toBeTruthy();
  });

  it("renders complete Hindi content on the limits and lost-money pages", () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "empty" }),
    }));
    render(<App />);
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "hi" } });
    fireEvent.click(screen.getByRole("button", { name: "सीमाएँ और गोपनीयता" }));
    expect(screen.getByText(/यह पंजीकरण या प्रस्ताव की पुष्टि/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "पैसे खो गए हों तो" }));
    expect(screen.getByText(/राष्ट्रीय साइबर-धोखाधड़ी हेल्पलाइन 1930/)).toBeTruthy();
  });
});
