import { triggerSync } from "@/lib/sync/engine";

/** Pull-to-refresh triggers one sync cycle (push pending edits, pull deltas). */
export function refreshData(): Promise<void> {
  return triggerSync();
}
