# Security

## Reporting a concern

Please report suspected vulnerabilities privately through the repository's GitHub Security Advisories feature when it is enabled. Otherwise, contact the maintainers through a private channel. Do not open a public issue containing exploit details, message bodies, personal information, credentials, or account data.

Include the affected component, version or commit, impact, and a minimal reproduction that does not expose real user data. Allow maintainers reasonable time to investigate and prepare a fix before public disclosure.

## Security boundaries

- PayPause is a screening aid; it does not verify identities, block transactions, or recover funds.
- The API avoids logging request bodies and does not persist analyzed messages.
- Do not submit passwords, full account numbers, or other unnecessary sensitive information.
- Official links and brand-domain entries require human verification before deployment.
- Dependency audits run in CI for Python requirements and all frontend dependencies, including development tools.
