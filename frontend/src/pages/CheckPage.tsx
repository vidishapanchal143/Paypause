import type { PropsWithChildren } from "react";

export function CheckPage({ children }: PropsWithChildren) {
  return <div className="page page-check" data-page="check">{children}</div>;
}
