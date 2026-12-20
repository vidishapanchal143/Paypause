module.exports = {
  ci: {
    collect: {
      startServerCommand: "node lighthouse-server.mjs",
      startServerReadyPattern: "PAYPAUSE_LH_READY",
      startServerReadyTimeout: 30000,
      url: ["http://127.0.0.1:4173"],
      numberOfRuns: 3
    },
    assert: {
      assertions: {
        "categories:performance": ["warn", { minScore: 0.8 }],
        "categories:accessibility": ["error", { minScore: 1.0 }]
      }
    },
    upload: { target: "filesystem", outputDir: "./lhci_reports" }
  }
};
