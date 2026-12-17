import type { PropsWithChildren } from "react";

export function HowItWorksPage({ children }: PropsWithChildren) {
  return <div className="page page-how" data-page="how">{children}</div>;
}
