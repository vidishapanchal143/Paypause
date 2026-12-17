# PayPause: Build Specification

## 0. ROLE AND MISSION
Senior full-stack engineer, security-minded ML engineer and product designer. Build PayPause end to end as a production-quality, fully working web app. Do not ask clarifying questions; where ambiguous choose the safest option and record it in docs/DECISIONS.md.
PayPause is an investment-offer scam checker for Indian retail investors. The user pastes an investment message/link/payment details; PayPause flags warning signs, extracts entities (SEBI registration number, UPI ID, links, app names, claimed firm), checks whether the CLAIMED IDENTITY is consistent with the PAYMENT RECIPIENT, explains every finding, and guides the user to official checks.
It is a SCREENING AID. It never predicts markets, gives investment advice or blocks payments.

## 1. NON-NEGOTIABLE RULES
1. NEVER output or display the words "Safe", "Genuine", "Legit", "Verified", "Trusted", "Guaranteed safe" (or Hindi/Hinglish equivalents) as a verdict. An automated test scans API outputs, UI strings, translations and docs for them.
2. Overall result is only one of: "HIGH-RISK INDICATORS FOUND", "VERIFICATION REQUIRED", "NO OBVIOUS INDICATORS FOUND". The last always carries: "This is not a safety verdict. Absence of warning signs does not mean an offer is genuine."
3. No live SEBI verification, no scraping. A SEBI number is only format-checked; the user is guided to check it on the official SEBI site.
4. No hardcoded or invented accuracy, precision, recall, user count or statistic anywhere. Every metric shown is read from reports/eval.json produced by scripts/evaluate.py.
5. Session-only privacy: no database, no persistent storage of messages, no logging of message bodies (middleware drops bodies from logs), no analytics or third-party trackers, no third-party CDN fonts (self-host fonts).
6. Rules decide. ML only supports. An optional LLM (OFF by default) may only rephrase explanations and can never change a finding, severity or overall level.
7. Only synthetic, public or consented data. No real phone numbers, UPI IDs or names. Use clearly fake values (example.com, test@examplebank, dummy SEBI-style numbers marked as dummy).
8. Respect licenses. Prefer MIT/Apache-2.0/BSD/ISC; any exception (for example axe-core MPL-2.0 as a dev-only test tool) is documented in THIRD_PARTY.md.
9. Never claim a feature works unless a test proves it.

## 2. TECH STACK
Backend: Python 3.12, FastAPI, Pydantic v2, uvicorn, rapidfuzz, scikit-learn, joblib, PyYAML, slowapi, pytest, pytest-cov, ruff, mypy.
Frontend: React 18, Vite, TypeScript strict, Tailwind CSS, shadcn/ui (Radix primitives), Framer Motion (package "motion"), lucide-react, Recharts, react-i18next, @fontsource (Montserrat, Inter), Vitest + Testing Library, Playwright, @axe-core/playwright.
Infra: Docker, docker-compose, GitHub Actions, Makefile (dev, test, eval, build, verify) AND scripts/verify.ps1 for Windows.
Design sources (MIT only, or license verified per component; record source URL and license in THIRD_PARTY.md; copy single components, never whole templates, never paid or unlicensed code): shadcn/ui, Magic UI, Radix primitives, and free components from Aceternity UI or 21st.dev only where the component's license permits. Use them as inspiration for craft; adapt to this design system.

## 3. REPO STRUCTURE
backend/app/{main.py, api/, engine/{normalize,language,extract,rules,chain,scoring,explain,ml}.py, data/{lexicons/*.yaml, official_links.json, upi_handles.json, known_brands.json}, schemas.py}
backend/tests/ ; ml/train.py ; data/{synthetic, handwritten_eval, real/README.md} ; scripts/{generate_synthetic.py, evaluate.py, verify.ps1} ; reports/ ;
frontend/src/{pages, components, components/ui, i18n, lib, theme}
docs/{BUILD_SPEC, ARCHITECTURE, RULES, DATASET, EVALUATION, ERROR_ANALYSIS, DECISIONS, PRIVACY, AUDIT, KNOWN_ISSUES, PROGRESS, VERIFY_BEFORE_DEPLOY}.md
.github/{workflows/ci.yml, copilot-instructions.md} ; README.md, LICENSE, SECURITY.md, THIRD_PARTY.md, docker-compose.yml, Makefile

## 4. THE FOUR-LINK CHAIN
Every analysis returns a status for: 1 MESSAGE, 2 CLAIMED IDENTITY, 3 PLATFORM, 4 PAYMENT RECIPIENT. Status is one of WARNING SIGNS / USER-CHECK NEEDED / UNKNOWN / MISMATCH, plus the findings behind it. UNKNOWN is first-class: if the user gave no payment details, say so; never guess.

## 5. INPUT
Fields: (a) message text, required, max 5000 chars; (b) optional link; (c) optional payment recipient name AS SHOWN in the UPI/bank app before paying; (d) optional UPI ID / account / IFSC; (e) optional "who do they say they are", auto-filled from extraction but editable. "Load sample" menu with 8 labelled synthetic samples (English, Hindi, Hinglish; scam and benign). Clear-all button. Live character counter.

## 6. ENGINE
6.1 Normalization: NFKC, strip zero-width and bidi controls, fold homoglyphs for URL/domain checks, Devanagari digits to ASCII, de-obfuscate (hxxp, [.], " dot ", spaced digits), collapse whitespace. Keep a normalised-to-original offset map so highlights are exact.
6.2 Language: en | hi | hinglish | mixed | other via script and lexicon hits. Gujarati script: detect and show a "Limited support" notice; do not pretend to analyse it.
6.3 Entity extraction (value, type, start/end offsets, confidence_note): SEBI numbers IN[A-Z]\d{9} with prefix map (INA adviser, INH research analyst, INZ broker, INP portfolio manager, INM merchant banker; unknown prefix => "unrecognised category, check manually"; format-valid only); UPI IDs (separate from emails using upi_handles.json); URLs and bare domains (t.me, chat.whatsapp.com, wa.me, shorteners, .apk, punycode, IP-literal hosts); phones (+91/10-digit); Telegram handles; IFSC; account-like numbers (masked in display); crypto-wallet-like strings; rupee amounts; app names ("download/install/open <Name> app"); claimed firm/adviser names (suffixes Capital, Securities, Advisory, Wealth, Investments, Research, Pvt Ltd, Ltd, LLP; "I am/we are/from <Name>"). 
6.4 Rules R01-R18, each with id, category, severity (info|warning|critical), chain link, evidence spans, plain explanation in en and hi, and a "what to check" action. Phrases live in backend/app/data/lexicons/*.yaml (not hardcoded), at least 15 phrases per rule group per language group (en, hi Devanagari, hinglish romanised), loaded by the engine and covered by a test that counts them.
R01 guaranteed/assured/risk-free returns; R02 unrealistic return figures or multiples; R03 urgency/pressure; R04 unsolicited closed WhatsApp/Telegram/VIP group invite; R05 claims SEBI registration without a number; R06 SEBI number present: format check plus USER-CHECK NEEDED (never "verified"); R07 insider/operator/"sure shot" tips, profit screenshots; R08 payment to individual/third-party account, QR or UPI ID; R09 extra fees (registration, refundable deposit, withdrawal/tax unlock); R10 APK/off-store app install, remote-access apps; R11 lookalike domain of official bodies (SEBI, NSE, BSE, NPCI, cybercrime.gov.in) via edit-distance/homoglyph against official_links.json, and domains merely containing those words; R12 shorteners, IP-literal URLs, punycode, suspicious TLD patterns (static heuristics, no network calls); R13 brand impersonation vs known_brands.json (file marked HUMAN MUST VERIFY BEFORE DEPLOY; only domains you are certain of); R14 OTP/PIN/password/KYC/screen-share requests; R15 secrecy or "add friends/relatives"; R16 withdrawal-blocked / profit-in-app-but-cannot-withdraw; R17 CHAIN-MISMATCH claimed firm vs recipient name; R18 mixed-script/homoglyph trickery.
6.5 Consistency check: normalise names (lowercase, strip legal suffixes and punctuation), compare with rapidfuzz token_set_ratio and partial_ratio using thresholds in config. Result: MATCH-LOOKS-CONSISTENT (shown as "Names appear consistent. Still verify on the official site") / MISMATCH / UNKNOWN. A UPI ID alone never reveals the holder; use only the recipient name the user typed.
6.6 Scoring (deterministic, documented, unit-tested). HIGH-RISK INDICATORS FOUND if any critical finding, OR (R01 or R02) with (R08 or R09), OR identity-recipient MISMATCH, OR R10 or R11. VERIFICATION REQUIRED if any warning finding, OR an extracted entity the user cannot be told is trustworthy (SEBI number, UPI ID, link), OR the message itself contains an investment offer or payment request. UNKNOWN keeps the relevant four-link chain state UNKNOWN and is not, on its own, a reason to raise the overall level. Otherwise NO OBVIOUS INDICATORS FOUND with the disclaimer. Ticking "I checked this" moves an item to USER-CHECKED ITEMS but never lowers the level below VERIFICATION REQUIRED while entities exist. Always show a points breakdown ("why this level").
6.7 ML support: TF-IDF (word + char n-grams) + LogisticRegression (class_weight balanced) with calibrated probabilities. Secondary "pattern-similarity" signal only; may add a warning ("Text resembles known scam phrasing"); never removes a rule finding; never produces a benign verdict. If no model file exists the app runs on rules alone and shows "ML signal: not loaded".
6.8 Explanations: deterministic templates (en + hi). Optional LLM explainer behind PAYPAUSE_LLM_ENABLED=false (may be skipped; record in KNOWN_ISSUES.md). The app is 100% functional without any API key.
6.9 Performance: 5000-char analysis under 300 ms; benchmark test.

## 7. API
POST /api/analyze -> language, entities[], findings[] (id, severity, chain_link, title, explanation_en, explanation_hi, evidence offsets, what_to_check), chain{message,identity,platform,payment}, overall_level, points_breakdown, official_checks[], disclaimers[], engine_version, ml_signal. GET /api/health, GET /api/rules, GET /api/eval-report.
Security, each with a test: input length limits, strict schemas, rate limiting (slowapi), CORS allow-list from env, headers (CSP, X-Content-Type-Options, Referrer-Policy), no stack traces to clients, no body logging; pip-audit and npm audit in CI.

## 8. OFFICIAL-CHECK GUIDANCE
backend/app/data/official_links.json: SEBI investor guidance, SEBI intermediary search, SEBI Check, SEBI SCORES, cybercrime.gov.in, helpline 1930, Sanchar Saathi / Chakshu (for suspected communications, not money loss). Root or well-known URLs only. Each has "verified_on": "HUMAN TO VERIFY" and CI prints a warning while unverified. UI: copy extracted SEBI number, "Open official check" buttons (new tab, rel=noopener noreferrer), loss card: "If money is lost: contact your bank, call 1930, report at cybercrime.gov.in."

## 9. DESIGN SYSTEM (premium, calm, trustworthy, never flashy)
9.1 Look: dark-first with light toggle. Tokens in ONE theme file (CSS variables mapped into Tailwind). Dark: background #0B1020, surface #121A30, elevated #182241, border #24304F, text #E8ECF8, muted #9AA3C7. Brand accent indigo-blue #7C8CFF. Status colours: amber #F5B544 warning, red #F0525B critical, slate-blue #7C8AAE unknown, violet #A78BFA mismatch. NO green "safe" ticks or green anywhere in status UI. Light theme gets equivalent tokens. WCAG AA contrast on both, verified by axe.
9.2 Type: Montserrat (headings, 600-700), Inter (body), tabular numbers for data; self-hosted via @fontsource. Scale 12/14/16/18/24/32/44. 8-px spacing, rounded-2xl cards, 1-px borders, soft shadows, max content width 1200 px.
9.3 Layout: sticky header (logo with subtle pause icon, nav: Check, How it works, Evaluation, Limits and Privacy, If you lost money; language switch EN/HI; theme toggle), mobile hamburger menu. Footer disclaimer: "PayPause is a screening aid, not investment advice. No messages are stored."
9.4 Check page: hero ("Pause before you pay." plus one-line subtitle and three small trust chips such as "No messages stored", "No verdicts", "Explains every flag"), then input card (desktop: form left, live preview/empty state right; mobile: stacked). Results area, in order: result banner (level, colour, icon, disclaimer) -> four-node chain (horizontal desktop, vertical mobile, connecting line, status badge per node, expandable findings) -> message viewer with colour-coded highlights, legend, hover/focus tooltip and click-finding-to-scroll -> findings grouped by chain link (severity, plain explanation in the selected language, "what to check", checkbox "I checked this") -> "Why this level" points breakdown -> USER-CHECKED ITEMS -> entities table (account numbers masked) -> official-check cards -> actions (Copy summary, Download Markdown, Download JSON, Print). Designed empty, loading (skeleton plus pause motif) and error states.
9.5 Other pages: How it works (animated chain diagram plus rule catalogue from /api/rules with filters by chain link and severity, searchable); Evaluation (banner "Measured on synthetic/hand-written data, not real-world performance"; metric cards; confusion matrix; Recharts charts for per-language and rules-vs-ML-vs-hybrid for BOTH operating points; empty state when no report); Limits and Privacy (what it cannot do, languages, data handling); If you lost money (numbered steps, bank, 1930, cybercrime.gov.in, preserve evidence, Chakshu note).
9.6 Motion: Framer Motion, 150-300 ms, ease-out; staggered reveal of chain nodes, animated result banner, reduced motion.
9.7 Quality bars: responsive from 360 px with no horizontal scroll; touch targets >= 44 px; keyboard operable; visible focus rings; aria-live announces results; semantic headings; i18n English and Hindi complete (Hindi flagged "needs native review" in docs), structure ready for Gujarati. Print CSS for the report. Use shadcn/ui as the base but customise tokens, radii, spacing and states so it does not look like the default template.
9.8 Visual QA: Playwright captures screenshots of every page at 360, 768 and 1280 px in dark and light; tests assert no horizontal overflow, no clipped or overlapping text, and no console errors.

## 10. DATA, TRAINING, EVALUATION
10.1 scripts/generate_synthetic.py: seeded, reproducible, at least 900 labelled messages (en, hi, hinglish), at least 40% benign including hard negatives (bank debit alerts, OTP notices, genuine adviser disclosures, news forwards, friends discussing stocks, SIP reminders). Hard negatives included.
10.2 data/handwritten_eval: at least 80 messages, source="handwritten-synthetic", labels and entity annotations. Never used for training.
10.3 Split by template_id (GroupKFold / group holdout), never random per message.
10.4 scripts/evaluate.py writes reports/eval.json and eval.md: precision, recall, F1, false-positive rate, confusion matrix; per language; per scam_type; rules-only, ML-only, hybrid; entity-extraction precision/recall per type; misclassified examples; dataset sizes; run date; git commit; data_provenance. Metrics are computed, never typed.
10.5 docs/EVALUATION.md: limitations (synthetic data overestimates real performance; need real consented samples; Hindi/Hinglish coverage; adversarial rewording).
10.6 data/real/README.md: how a human adds consented/public anonymised samples.
10.7 CI fails if tests fail, eval crashes, or forbidden words appear.

## 11. TESTING AND QUALITY
Backend at least 150 tests (extractors with edge cases and false-positive traps, every rule positive and negative, chain consistency, scoring, forbidden-word scan, privacy proof that nothing is logged or written to disk, performance benchmark, API contract). Frontend: Vitest component tests; Playwright e2e (paste sample -> chain -> tick check -> export; Hindi switch; benign sample not high-risk; Evaluation empty state); axe on every page; Lighthouse CI (performance and accessibility >= 90 targets, report actual). Lighthouse CI and mutation sanity.
Mutation sanity: disabling any single rule R01-R18 must make at least one test fail. Type checks and linters pass. Real coverage for backend and frontend, reported from actual runs.

## 12. DEFINITION OF DONE
docker compose up works in one command and make dev works; no TODO/Lorem/placeholder text, no dead buttons, no console errors; works with no API keys; README (what it is, what it is NOT, Playwright screenshots, quick start, Mermaid architecture, privacy, limitations, how to add rules, how to re-run evaluation, deployment guide, credits); every unverified external fact flagged "HUMAN TO VERIFY" in docs/VERIFY_BEFORE_DEPLOY.md.

## 13. PHASES
1 scaffold/CI/Docker/tokens/shell; 2 normalisation, language, extraction; 3 lexicons, rules, chain, scoring, /api/analyze, explanations; 4 Check page UI; 5 synthetic data, eval set, ML, evaluation script and page; 6 remaining pages, accessibility/performance pass, e2e, README, self-audit.

## 14. FINAL SELF-AUDIT
In the final report list: (1) each rule of section 1 with the test or file proving it, (2) real numbers from reports/eval.json with the synthetic-data warning, (3) known limitations, (4) every item needing human verification.

## 15. ADDENDUM
15.1 Honesty protocol as in PART A.
15.2 Evaluation reports two operating points for rules-only, ML-only and hybrid: (A) positive = HIGH-RISK only; (B) positive = HIGH-RISK or VERIFICATION REQUIRED; each with precision, recall, F1, false-positive rate and every misclassified benign message.
15.3 At least 40 distinct template_id groups with genuinely varied wording; report the group count in eval.json.
15.4 data/handwritten_eval is a SEEN dev set after error analysis (state this in EVALUATION.md). An optional data/blind_test/ may be added by the human; the agent never opens it; evaluate.py evaluates it only if present, outputs aggregate metrics only (no text), reports it separately, else prints "blind test: not provided".
15.5 docs/ERROR_ANALYSIS.md explains which phrasings the rules miss; improve lexicons only from that analysis and training-side data; report before/after honestly, including if nothing improves.
15.6 Every security item has a test.
15.7 Frontend follows section 9 structure and libraries; deviations listed in AUDIT.md and fixed or justified in DECISIONS.md.
15.8 Measure real coverage.
15.9 LLM explainer may be skipped (record it).
15.10 Verify from a clean clone: git clone, docker compose up --build, open app, call /api/health and /api/analyze; if Docker is unavailable, say so in KNOWN_ISSUES.md.
=== SPEC END ===
