export function analysisFixture(highRisk: boolean) {
  const findings = highRisk
    ? [{
        id: "R01",
        severity: "critical",
        chain_link: "message",
        title: "Guaranteed or risk-free return language",
        explanation_en: "A high-risk pattern was found.",
        explanation_hi: "लाभ की गारंटी का दावा मिला।",
        evidence: [],
        what_to_check: "Compare details with official sources.",
      }]
    : [];

  return {
    language: "en",
    entities: [],
    findings,
    chain: {
      message: { status: highRisk ? "WARNING SIGNS" : "UNKNOWN", findings: highRisk ? ["R01"] : [] },
      identity: { status: "UNKNOWN", findings: [] },
      platform: { status: "UNKNOWN", findings: [] },
      payment: { status: "UNKNOWN", findings: [] },
    },
    overall_level: highRisk ? "HIGH-RISK INDICATORS FOUND" : "NO OBVIOUS INDICATORS FOUND",
    points_breakdown: highRisk ? [{ rule: "R01", points: 3, severity: "critical" }] : [],
    official_checks: [],
    disclaimers: [
      "PayPause is a screening aid, not investment advice.",
      "Absence of warning signs does not establish offer status.",
    ],
    engine_version: "test",
    ml_signal: "ML signal: not loaded",
  };
}

export function isHighRiskSample(message: string) {
  return /guaranteed|pakka|daily return|profit/i.test(message);
}
