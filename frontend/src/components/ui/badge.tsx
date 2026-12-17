import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type BadgeTone = "warning" | "critical" | "unknown" | "mismatch" | "neutral";

const toneStyles: Record<BadgeTone, string> = {
  warning: "border-warning/40 bg-warning/10 text-warning",
  critical: "border-critical/40 bg-critical/10 text-critical",
  unknown: "border-unknown/40 bg-unknown/10 text-unknown",
  mismatch: "border-mismatch/40 bg-mismatch/10 text-mismatch",
  neutral: "border-white/15 bg-white/5 text-inherit",
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone };

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold tracking-wide", toneStyles[tone], className)}
      {...props}
    />
  );
}
