module.exports = {
  ci: {
    collect: {
      startServerCommand: "node lighthouse-server.mjs",
      startServerReadyPattern: "PAYPAUSE_LH_READY",
      startServerReadyTimeout: 30000,
      url: ["http://127.0.0.1:4173"],
      numberOfRuns: 1
    },
    assert: {
      assertions: {
        "categories:performance": ["warn", { minScore: 0.9 }],
        "categories:accessibility": ["error", { minScore: 0.9 }]
      }
    },
    upload: { target: "filesystem", outputDir: "./lhci_reports" }
  }
};
