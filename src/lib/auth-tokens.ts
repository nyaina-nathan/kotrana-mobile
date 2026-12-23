/**
 * Web token store.
 *
 * The access token lives in memory only. The refresh token is persisted in
 * localStorage so a page reload can obtain a new access token; it is never
 * placed in a cookie or URL.
 */

export type StoredTokens = {
  accessToken: string;
  refreshToken: string;
};

const REFRESH_TOKEN_KEY = "kotrana:auth:refresh-token";

let accessToken: string | null = null;
let refreshToken: string | null = null;
let hydrated = false;
let hydration: Promise<void> | null = null;

function readStoredRefreshToken(): string | null {
  try {
    return globalThis.localStorage?.getItem(REFRESH_TOKEN_KEY) ?? null;
  } catch {
    return null;
  }
}

function hydrate(): Promise<void> {
  if (hydrated) {
    return Promise.resolve();
  }
  hydration ??= Promise.resolve()
    .then(() => {
      if (refreshToken === null) {
        refreshToken = readStoredRefreshToken();
      }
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
    globalThis.localStorage?.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  } catch {
    // The session still works until the page reloads.
  }
}

export async function clearTokens(): Promise<void> {
  accessToken = null;
  refreshToken = null;
  hydrated = true;
  try {
    globalThis.localStorage?.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Nothing else to do.
  }
}
