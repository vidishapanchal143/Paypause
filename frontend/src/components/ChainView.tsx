import { motion, useReducedMotion } from "motion/react";
import { Badge } from "./ui/badge";

type ChainStatus = "WARNING SIGNS" | "USER-CHECK NEEDED" | "UNKNOWN" | "MISMATCH";
type ChainNode = { status: ChainStatus; findings: string[] };
type Finding = { id: string; title: string; explanation_en: string; explanation_hi: string };

type ChainViewProps = {
  chain: Record<string, ChainNode>;
  labels: string[];
  findings: Finding[];
  language: "en" | "hi";
  t: (key: string) => string;
};

const links = ["message", "identity", "platform", "payment"];
const statusKey: Record<ChainStatus, string> = {
  "WARNING SIGNS": "statusWarning",
  "USER-CHECK NEEDED": "statusCheck",
  UNKNOWN: "statusUnknown",
  MISMATCH: "statusMismatch",
};
const statusTone: Record<ChainStatus, "warning" | "critical" | "unknown" | "mismatch"> = {
  "WARNING SIGNS": "warning",
  "USER-CHECK NEEDED": "unknown",
  UNKNOWN: "unknown",
  MISMATCH: "mismatch",
};

export function ChainView({ chain, labels, findings, language, t }: ChainViewProps) {
  const reduceMotion = useReducedMotion();
  return (
    <ol className="chain" aria-label={t("chain")}>
      {links.map((link, index) => {
        const node = chain[link];
        const linkedFindings = findings.filter((finding) => node.findings.includes(finding.id));
        return (
          <motion.li
            key={link}
            className="node"
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: reduceMotion ? 0 : index * 0.045, ease: "easeOut" }}
          >
            <div className="node-top">
              <span aria-hidden="true">{index + 1}</span>
              <small>{labels[index]}</small>
            </div>
            <Badge tone={statusTone[node.status]}>{t(statusKey[node.status])}</Badge>
            {linkedFindings.length > 0 && (
              <details className="chain-details">
                <summary>{t("chainDetails")} ({linkedFindings.length})</summary>
                <ul>
                  {linkedFindings.map((finding) => (
                    <li key={finding.id}>
                      <strong>{finding.id}</strong> — {language === "hi" ? finding.explanation_hi : finding.explanation_en}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}
