import { useSyncExternalStore } from "react";

export type SyncStatus = "idle" | "syncing" | "offline" | "error" | "needs-reauth";

export type SyncState = {
  status: SyncStatus;
  pending: number;
  lastSyncedAt: string | null;
  error: string | null;
};

const INITIAL_STATE: SyncState = {
  status: "idle",
  pending: 0,
  lastSyncedAt: null,
  error: null,
};

let state: SyncState = INITIAL_STATE;
const listeners = new Set<() => void>();

export function getSyncState(): SyncState {
  return state;
}

export function subscribeSyncState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateSyncState(patch: Partial<SyncState>): void {
  const next: SyncState = { ...state, ...patch };
  if (
    next.status === state.status &&
    next.pending === state.pending &&
    next.lastSyncedAt === state.lastSyncedAt &&
    next.error === state.error
  ) {
    return;
  }
  state = next;
  for (const listener of listeners) {
    listener();
  }
}

export function resetSyncStatus(): void {
  updateSyncState({ status: "idle", error: null });
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(subscribeSyncState, getSyncState, getSyncState);
}
