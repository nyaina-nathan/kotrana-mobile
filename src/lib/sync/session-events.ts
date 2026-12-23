const listeners = new Set<() => void>();

/** Fired when the server rejects the session even after a refresh attempt. */
export function notifySessionExpired(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeSessionExpired(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
