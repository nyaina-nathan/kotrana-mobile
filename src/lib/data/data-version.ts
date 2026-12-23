import { useSyncExternalStore } from "react";

let version = 0;
const listeners = new Set<() => void>();

export function getDataVersion(): number {
  return version;
}

export function subscribeDataVersion(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Signal that local data changed so every subscribed query re-runs. */
export function notifyDataChanged(): void {
  version += 1;
  for (const listener of listeners) {
    listener();
  }
}

export function useDataVersion(): number {
  return useSyncExternalStore(
    subscribeDataVersion,
    getDataVersion,
    getDataVersion,
  );
}
