import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChainView } from "./ChainView";
import { MessageViewer } from "./MessageViewer";
import { MetricChart } from "./MetricChart";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: media.includes("reduced-motion"),
    media,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("analysis components", () => {
  it("renders evidence spans in the submitted message", () => {
    render(
      <MessageViewer
        message="Guaranteed profit is promised."
        findings={[{
          id: "R01",
          severity: "critical",
          title: "Guaranteed returns",
          evidence: [{ start: 0, end: 10 }],
          explanation_en: "A promise pattern was found.",
          explanation_hi: "लाभ का वादा मिला।",
        }]}
        language="en"
        t={(key) => key}
      />,
    );

    expect(screen.getByText("Guaranteed")).toBeTruthy();
    expect(screen.getByLabelText("Guaranteed returns: A promise pattern was found.")).toBeTruthy();
  });

  it("renders the four chain nodes and linked rule finding", () => {
    render(
      <ChainView
        chain={{
          message: { status: "WARNING SIGNS", findings: ["R01"] },
          identity: { status: "UNKNOWN", findings: [] },
          platform: { status: "UNKNOWN", findings: [] },
          payment: { status: "MISMATCH", findings: [] },
        }}
        labels={["MESSAGE", "CLAIMED IDENTITY", "PLATFORM", "PAYMENT RECIPIENT"]}
        findings={[{
          id: "R01",
          title: "Guaranteed returns",
          explanation_en: "A promise pattern was found.",
          explanation_hi: "लाभ का वादा मिला।",
        }]}
        language="en"
        t={(key) => key}
      />,
    );

    expect(screen.getByRole("list", { name: "chain" }).children).toHaveLength(4);
    expect(screen.getByText("statusWarning")).toBeTruthy();
    expect(screen.getByText(/R01/)).toBeTruthy();
  });

  it("provides an accessible name for the evaluation chart", () => {
    render(
      <MetricChart
        systems={{
          rules_only: { precision: 0.8, recall: 0.7, f1: 0.75 },
          ml_only: { precision: 0.9, recall: 0.8, f1: 0.85 },
          hybrid: { precision: 0.85, recall: 0.75, f1: 0.8 },
        }}
        labels={{ rules: "Rules only", ml: "ML only", hybrid: "Hybrid" }}
        title="Evaluation metrics by system"
      />,
    );

    expect(screen.getByRole("img", { name: "Evaluation metrics by system" })).toBeTruthy();
  });
});
