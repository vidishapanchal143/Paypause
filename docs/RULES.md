# Rule catalogue

R01-R18 are implemented as deterministic rule identifiers. Each finding includes severity, chain link, evidence offsets, template explanations, and a what-to-check action. External registration or market status is never inferred.

The lexicon source is [`backend/app/data/lexicons/rule_phrases.yaml`](../backend/app/data/lexicons/rule_phrases.yaml). English, Devanagari Hindi and romanized Hinglish each contain at least 15 expanded phrases per rule group.

| ID | Category | Severity source | Chain source |
|---|---|---|---|
| R01 | Guaranteed or assured return | critical | message |
| R02 | Unrealistic return figures or multiples | critical | message |
| R03 | Urgency or pressure | warning | message |
| R04 | Closed group or channel invitation | warning | message |
| R05 | Adviser or broker claim without number | warning | identity |
| R06 | SEBI number format check | warning | identity |
| R07 | Insider or sure-shot tip | warning | message |
| R08 | Individual or third-party payment route | warning | payment |
| R09 | Registration, unlock or withdrawal fee | warning | payment |
| R10 | APK or remote-access request | warning | platform |
| R11 | Lookalike official body domain | warning | platform |
| R12 | Shortener, IP-literal or punycode link | warning | platform |
| R13 | Brand impersonation | warning | platform |
| R14 | Credential or screen-sharing request | critical | message |
| R15 | Secrecy or recruitment pressure | warning | message |
| R16 | Withdrawal blocked by extra payment | warning | message |
| R17 | Claimed identity and recipient mismatch | critical | payment |
| R18 | Mixed-script or homoglyph trickery | warning | platform |
