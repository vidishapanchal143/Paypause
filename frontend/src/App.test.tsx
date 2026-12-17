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
  vi.restoreAllMocks();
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
      expect(await screen.findByText("Independent blind test: not yet run")).toBeTruthy();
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

  it("renders an independent blind aggregate when the API exposes it", async () => {
    const metric = {
      precision: 0.75,
      recall: 0.6,
      f1: 0.666,
      false_positive_rate: 0.2,
      confusion_matrix: {
        true_negative: 4,
        false_positive: 1,
        false_negative: 2,
        true_positive: 3,
      },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "empty",
        blind_report: {
          record_count: 10,
          operating_points: {
            high_risk_only: {
              positive_definition: "HIGH-RISK only",
              overall: { rules_only: metric, ml_only: metric, hybrid: metric },
              per_language: { en: { rules_only: metric, ml_only: metric, hybrid: metric } },
            },
          },
        },
      }),
    }));
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Evaluation" }));
    expect(await screen.findByText("Independent blind test")).toBeTruthy();
    expect(screen.getByText("Aggregate blind-set report: 10")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Positive: HIGH-RISK only" })).toBeTruthy();
  });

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

  it("renders live preview and clears all entered fields", () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "empty" }),
    }));
    render(<App />);
    const message = screen.getByRole("textbox", { name: /Investment message/ });
    fireEvent.change(message, { target: { value: "A bank alert for Rs. 500" } });
    expect(screen.getAllByText("A bank alert for Rs. 500")).toHaveLength(2);
    expect(screen.getAllByText(/24/)).not.toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect((message as HTMLTextAreaElement).value).toBe("");
  });

  it("renders analysis chain, finding, checked item and JSON export", async () => {
    const createObjectUrl = vi.fn(() => "blob:paypause");
    const revokeObjectUrl = vi.fn();
    const NativeURL = globalThis.URL;
    class TestURL extends NativeURL {
      static createObjectURL = createObjectUrl;
      static revokeObjectURL = revokeObjectUrl;
    }
    vi.stubGlobal("URL", TestURL);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        language: "en",
        entities: [],
        findings: [{
          id: "R01",
          severity: "critical",
          chain_link: "message",
          title: "Guaranteed return",
          explanation_en: "A return guarantee was found.",
          explanation_hi: "वापसी की गारंटी मिली।",
          what_to_check: "Check an official source.",
          evidence: [],
        }],
        chain: {
          message: { status: "WARNING SIGNS", findings: ["R01"] },
          identity: { status: "UNKNOWN", findings: [] },
          platform: { status: "UNKNOWN", findings: [] },
          payment: { status: "UNKNOWN", findings: [] },
        },
        overall_level: "HIGH-RISK INDICATORS FOUND",
        points_breakdown: [{ rule: "R01", points: 3, severity: "critical" }],
        official_checks: [{
          title: "SEBI Check",
          url: "https://www.sebi.gov.in/",
          verified_on: "HUMAN TO VERIFY",
        }],
        disclaimers: ["A disclaimer"],
        engine_version: "test",
        ml_signal: "ML signal: not loaded",
      }),
    }));
    render(<App />);
    fireEvent.change(screen.getByRole("textbox", { name: /Investment message/ }), {
      target: { value: "Guaranteed profit. Pay now." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check the offer" }));
    expect(await screen.findByText("HIGH-RISK INDICATORS FOUND")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "The four-link chain" })).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "I checked this" }));
    expect(await screen.findByRole("heading", { name: "Items you marked as checked" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "JSON" }));
    expect(createObjectUrl).toHaveBeenCalled();
  });

  it("filters the How it works rule catalogue", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rules: [
          { id: "R01", title: "Return guarantee", severity: "critical", chain_link: "message", status: "available" },
          { id: "R08", title: "Payment route", severity: "warning", chain_link: "payment", status: "available" },
        ],
      }),
    }));
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "How it works" }));
    await screen.findByText("Implemented rule catalogue");
    fireEvent.change(screen.getByRole("textbox", { name: "Search" }), { target: { value: "Return" } });
    expect(screen.getByText("Return guarantee")).toBeTruthy();
  });
});
