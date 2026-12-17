# Human review before deployment

Do not treat these checks as completed until an accountable reviewer has checked and recorded the result.

## Official guidance and links

- [ ] Check all seven entries in `backend/app/data/official_links.json`; each is currently marked `HUMAN TO VERIFY`.
- [ ] Confirm the current SEBI investor guidance and intermediary-search URLs, and that each page is operated by the named authority.
- [ ] Confirm the SEBI SCORES URL and its intended complaint use.
- [ ] Confirm `https://cybercrime.gov.in/` and the national cyber-fraud helpline number `1930` using current Indian government sources.
- [ ] Confirm the Sanchar Saathi Chakshu URL and its reporting purpose.
- [ ] Review official links surfaced in API responses and the If you lost money page.

## Other deployment checks

- [ ] Human-review all entries in `backend/app/data/known_brands.json`; `Example Brokerage` is a fictional test brand, not an endorsement or a real-world list.
- [ ] Obtain native-speaker review of every Hindi page, result label, sample, and help message.
- [ ] Confirm the UPI handle patterns remain non-exhaustive and do not imply account ownership.
- [ ] Review privacy behavior and deployment logs; confirm request bodies are not recorded by proxies, hosting, or observability services.
- [ ] Review CORS origins, HTTPS, CSP, security headers, rate limits, and production secrets for the actual deployment environment.
- [ ] Run backend and frontend tests, Playwright, browser axe checks, Lighthouse CI, `pip-audit`, full `npm audit`, forbidden-word scan, and the evaluation script on the release candidate.
- [ ] Review the generated Lighthouse report and the synthetic/hand-written evaluation report; do not describe these as real-world accuracy measurements.
- [ ] Resolve the `axe-core` MPL-2.0 development-license exception or obtain approval; see `THIRD_PARTY.md`.
