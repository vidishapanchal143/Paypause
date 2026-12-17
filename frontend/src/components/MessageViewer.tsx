type Evidence = { start: number; end: number };
type MessageFinding = {
  id: string;
  severity: string;
  title: string;
  evidence: Evidence[];
  explanation_en: string;
  explanation_hi: string;
};

type MessageViewerProps = {
  message: string;
  findings: MessageFinding[];
  language: "en" | "hi";
  t: (key: string) => string;
};

export function MessageViewer({ message, findings, language, t }: MessageViewerProps) {
  const spans = findings
    .flatMap((finding) =>
      finding.evidence.map((span) => ({ ...span, finding })),
    )
    .filter((span) => span.start >= 0 && span.end > span.start && span.start < message.length)
    .sort((left, right) => left.start - right.start || right.end - left.end);

  const fragments: ReactNode[] = [];
  let cursor = 0;
  for (const [index, span] of spans.entries()) {
    const end = Math.min(span.end, message.length);
    if (span.start < cursor) continue;
    if (span.start > cursor) fragments.push(message.slice(cursor, span.start));
    fragments.push(
      <mark
        key={`${span.finding.id}-${index}`}
        id={`evidence-${span.finding.id}`}
        className={`evidence-mark ${span.finding.severity}`}
        tabIndex={0}
        title={`${span.finding.title}: ${language === "hi" ? span.finding.explanation_hi : span.finding.explanation_en}`}
        aria-label={`${span.finding.title}: ${language === "hi" ? span.finding.explanation_hi : span.finding.explanation_en}`}
      >
        {message.slice(span.start, end)}
      </mark>,
    );
    cursor = end;
  }
  if (cursor < message.length) fragments.push(message.slice(cursor));

  return (
    <section className="message-viewer" aria-labelledby="message-viewer-title">
      <h3 id="message-viewer-title">{t("messageViewer")}</h3>
      <div className="message-highlight-legend">
        <span><i className="legend-dot critical" />{t("criticalHighlight")}</span>
        <span><i className="legend-dot warning" />{t("warningHighlight")}</span>
      </div>
      <p className="message-text">{fragments}</p>
    </section>
  );
}
import type { ReactNode } from "react";

