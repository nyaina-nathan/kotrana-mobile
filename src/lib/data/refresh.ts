/**
 * Pull-to-refresh hook point. On web, queries are re-run directly by the
 * calling hook, so there is nothing to synchronize.
 */
export function refreshData(): Promise<void> {
  return Promise.resolve();
}
