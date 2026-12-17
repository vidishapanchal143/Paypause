import type { PropsWithChildren } from "react";

export function LimitsAndPrivacyPage({ children }: PropsWithChildren) {
  return <div className="page page-limits" data-page="limits">{children}</div>;
}
