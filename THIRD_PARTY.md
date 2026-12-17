# Third-party dependencies

Direct dependencies are pinned in `backend/requirements.txt` and `frontend/package.json`.

The application runtime dependencies are intended to use MIT, Apache-2.0, BSD, or ISC licenses. CI runs a production dependency audit; a complete transitive license inventory still requires review.

## License exception requiring human disposition

- `axe-core` 4.10.3 is MPL-2.0 and is a development-only dependency used by the requested accessibility tests. This license is outside the build specification's allow-list. It is not imported by the production application bundle, but the project must obtain approval for this test-tool exception or replace it with an allowed tool before claiming full license compliance.
- `@lhci/cli` is Apache-2.0 and `@playwright/test` is Apache-2.0.
