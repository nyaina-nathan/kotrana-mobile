import * as SecureStore from "expo-secure-store";

/**
 * Native token store.
 *
 * The access token lives in memory only. The refresh token is kept in the
 * platform secure store (Keychain / Keystore) so it survives app restarts.
 */

export type StoredTokens = {
  accessToken: string;
  refreshToken: string;
};

// SecureStore keys may only contain alphanumerics, ".", "-" and "_".
const REFRESH_TOKEN_KEY = "kotrana.auth.refresh-token";

let accessToken: string | null = null;
let refreshToken: string | null = null;
let hydrated = false;
let hydration: Promise<void> | null = null;

async function readStoredRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function hydrate(): Promise<void> {
  if (hydrated) {
    return Promise.resolve();
  }
  hydration ??= readStoredRefreshToken()
    .then((stored) => {
      if (refreshToken === null) {
        refreshToken = stored;
      }
      hydrated = true;
    })
    .catch(() => {
      hydrated = true;
    })
    .finally(() => {
      hydration = null;
    });
  return hydration;
}

export async function getAccessToken(): Promise<string | null> {
  return accessToken;
}

export async function getRefreshToken(): Promise<string | null> {
  await hydrate();
  return refreshToken;
}

export async function setTokens(tokens: StoredTokens): Promise<void> {
  accessToken = tokens.accessToken;
  refreshToken = tokens.refreshToken;
  hydrated = true;
  try {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
  } catch {
    // The session still works until the app restarts.
  }
}

export async function clearTokens(): Promise<void> {
  accessToken = null;
  refreshToken = null;
  hydrated = true;
  try {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    // Nothing else to do.
  }
}
