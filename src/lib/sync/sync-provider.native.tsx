import * as Network from "expo-network";
import { useEffect, useRef, type ReactNode } from "react";
import { AppState } from "react-native";

import { subscribeDataVersion } from "@/lib/data/data-version";
import {
  triggerSync,
  countPendingChanges,
  hasPendingChanges,
} from "@/lib/sync/engine";
import {
  getSyncState,
  resetSyncStatus,
  updateSyncState,
} from "@/lib/sync/sync-state";

const WRITE_DEBOUNCE_MS = 600;
const FOREGROUND_SYNC_INTERVAL_MS = 60_000;

function canAutoSync(): boolean {
  return getSyncState().status !== "needs-reauth";
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastIntervalSyncRef = useRef(0);

  useEffect(() => {
    resetSyncStatus();

    const refreshPending = () => {
      void countPendingChanges()
        .then((pending) => updateSyncState({ pending }))
        .catch(() => undefined);
    };

    const sync = () => {
      if (!canAutoSync()) {
        return;
      }
      void triggerSync();
    };

    refreshPending();
    sync();

    const clearTimer = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const unsubscribeData = subscribeDataVersion(() => {
      refreshPending();
      clearTimer();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        void hasPendingChanges()
          .then((hasPending) => {
            if (hasPending) {
              sync();
            }
          })
          .catch(() => undefined);
      }, WRITE_DEBOUNCE_MS);
    });

    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextState) => {
        if (nextState === "active") {
          sync();
        }
      },
    );

    const networkSubscription = Network.addNetworkStateListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        sync();
      }
    });

    const interval = setInterval(() => {
      if (AppState.currentState !== "active") {
        return;
      }
      const now = Date.now();
      if (now - lastIntervalSyncRef.current < FOREGROUND_SYNC_INTERVAL_MS) {
        return;
      }
      lastIntervalSyncRef.current = now;
      sync();
    }, FOREGROUND_SYNC_INTERVAL_MS);

    return () => {
      clearTimer();
      unsubscribeData();
      appStateSubscription.remove();
      networkSubscription.remove();
      clearInterval(interval);
    };
  }, []);

  return <>{children}</>;
}
