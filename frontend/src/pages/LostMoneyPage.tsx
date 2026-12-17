import type { PropsWithChildren } from "react";

export function LostMoneyPage({ children }: PropsWithChildren) {
  return <div className="page page-lost" data-page="lost">{children}</div>;
}
