import type { PropsWithChildren } from "react";

export function EvaluationPage({ children }: PropsWithChildren) {
  return <div className="page page-evaluation" data-page="evaluation">{children}</div>;
}
