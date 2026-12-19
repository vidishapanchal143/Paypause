import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
FORBIDDEN = re.compile(r"\b(?:safe|genuine|legit|trusted|verified)\b", re.I)


def audit() -> None:
    failures = []
    for path in ROOT.rglob("*"):
        relative_parts = path.relative_to(ROOT).parts
        if relative_parts[:2] == ("data", "blind_test"):
            continue
        if not path.is_file() or any(part in {".git", ".venv", "node_modules", "dist", ".mypy_cache", ".pytest_cache", ".lighthouseci", "lhci_reports", "test-results", "coverage"} for part in path.parts):
            continue
        if path.name in {"package.json", "package-lock.json"}:
            continue
        if path == Path(__file__).resolve() or path.name == "BUILD_SPEC.md":
            continue
        if path.suffix.lower() not in {".py", ".ts", ".tsx", ".js", ".json", ".md", ".html", ".css", ".yaml", ".yml"}:
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        if FORBIDDEN.search(text):
            failures.append(str(path.relative_to(ROOT)))
    if failures:
        raise SystemExit("Forbidden wording found in: " + ", ".join(failures))
    links_path = ROOT / "backend" / "app" / "data" / "official_links.json"
    if links_path.is_file():
        import json
        links = json.loads(links_path.read_text(encoding="utf-8"))
        unverified = [link["title"] for link in links if link.get("verified_on") == "HUMAN TO VERIFY"]
        if unverified:
            print("HUMAN TO VERIFY: " + ", ".join(unverified))


if __name__ == "__main__":
    audit()
