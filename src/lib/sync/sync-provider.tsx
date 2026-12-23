import type { ReactNode } from "react";

/** Web stays online-only and talks to the HTTP API directly. */
export function SyncProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
