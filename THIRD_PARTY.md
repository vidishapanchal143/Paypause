# Third-party dependencies

Direct Python dependencies are pinned in `backend/requirements.txt`; direct frontend dependencies are pinned in `frontend/package.json` and `frontend/package-lock.json`. CI runs `pip-audit` against the Python requirements and full `npm audit`, including development dependencies. Keep both reports with release validation and update the lockfile when a finding has a compatible fix.

The application runtime dependency licenses are intended to use MIT, Apache-2.0, BSD, or ISC. A generated inventory of all transitive licenses has not yet been reviewed; do not claim license compliance until that review is finished.

## License exception requiring disposition

- `axe-core` 4.10.3 and `@axe-core/playwright` 4.14.1 are development-only dependencies used by accessibility tests. `axe-core` is MPL-2.0, outside the stated license allow-list. Neither is imported by the production application bundle, but the project must obtain approval for this test-tool exception or replace it with an allowed tool before claiming full license compliance.
- `@lhci/cli` is Apache-2.0 and `@playwright/test` is Apache-2.0. Their presence does not replace the required transitive license review.

## Design sources

- Tailwind CSS: MIT, https://github.com/tailwindlabs/tailwindcss
- shadcn/ui: MIT, https://ui.shadcn.com/
- Radix primitives: MIT, https://www.radix-ui.com/
- Motion: MIT, https://motion.dev/
- Recharts: MIT, https://recharts.org/
- Lucide: ISC, https://lucide.dev/
- Inter and Montserrat through @fontsource: SIL Open Font License
- Three.js 0.187.0: MIT, https://www.npmjs.com/package/three
- React Three Fiber 8.18.0: MIT, https://www.npmjs.com/package/@react-three/fiber
