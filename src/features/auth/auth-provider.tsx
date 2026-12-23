import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { getBootstrapFailure } from "@/features/auth/validation";
import { dataStore } from "@/lib/data/store";
import {
  ApiError,
  getCurrentUser,
  loginRequest,
  logoutRequest,
  registerRequest,
  type LoginInput,
  type RegisterInput,
  type User,
} from "@/lib/api";
import { subscribeSessionExpired } from "@/lib/sync/session-events";

export type AuthStatus =
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "error";

type AuthState = {
  status: AuthStatus;
  user: User | null;
  bootstrapError: string | null;
};

type AuthContextValue = AuthState & {
  notice: string | null;
  clearNotice: () => void;
  bootstrap: () => Promise<void>;
  signIn: (input: LoginInput) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<{ autoSignedIn: boolean }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const SESSION_CACHE_KEY = "kotrana:session-user";

async function loadCachedUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) {
      return null;
    }
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") {
      return null;
    }
    const record = value as Record<string, unknown>;
    if (
      typeof record.id !== "string" ||
      record.id.length === 0 ||
      typeof record.email !== "string" ||
      typeof record.displayName !== "string" ||
      typeof record.createdAt !== "string"
    ) {
      return null;
    }
    return {
      id: record.id,
      email: record.email,
      displayName: record.displayName,
      createdAt: record.createdAt,
    };
  } catch {
    return null;
  }
}

async function cacheUser(user: User): Promise<void> {
  try {
    await AsyncStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(user));
  } catch {
    // The session still works online even if caching fails.
  }
}

async function clearCachedUser(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSION_CACHE_KEY);
  } catch {
    // Nothing else to do.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: "loading",
    user: null,
    bootstrapError: null,
  });
  const [notice, setNotice] = useState<string | null>(null);
  // Bumped whenever the signed-in identity changes so stale background
  // session checks cannot resurrect a session the user already left.
  const sessionGeneration = useRef(0);

  const checkSession = useCallback(async () => {
    try {
      const user = await getCurrentUser();
      await dataStore.prepareUser(user.id);
      await cacheUser(user);
      setState({ status: "authenticated", user, bootstrapError: null });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clearCachedUser();
        setState({ status: "unauthenticated", user: null, bootstrapError: null });
        return;
      }
      if (__DEV__) {
        console.warn("[auth] session check failed", error);
      }
      setState({
        status: "error",
        user: null,
        bootstrapError: getBootstrapFailure(error),
      });
    }
  }, []);

  const verifyCachedSession = useCallback(async (cachedUser: User) => {
    const generation = sessionGeneration.current;
    try {
      const user = await getCurrentUser();
      if (generation !== sessionGeneration.current) {
        return;
      }
      if (user.id !== cachedUser.id) {
        await dataStore.prepareUser(user.id);
      } else if (
        user.email !== cachedUser.email ||
        user.displayName !== cachedUser.displayName
      ) {
        await cacheUser(user);
      }
      if (generation !== sessionGeneration.current) {
        return;
      }
      setState({ status: "authenticated", user, bootstrapError: null });
    } catch (error) {
      if (generation !== sessionGeneration.current) {
        return;
      }
      if (error instanceof ApiError && error.status === 401) {
        await clearCachedUser();
        setNotice("Your session expired. Sign in again to sync your changes.");
        setState({ status: "unauthenticated", user: null, bootstrapError: null });
      }
      // Offline or server errors keep the cached session signed in.
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setState({ status: "loading", user: null, bootstrapError: null });
    const cachedUser = await loadCachedUser();
    if (cachedUser) {
      try {
        await dataStore.prepareUser(cachedUser.id);
      } catch (error) {
        if (__DEV__) {
          console.warn("[auth] local database failed to open", error);
        }
        setState({
          status: "error",
          user: null,
          bootstrapError: getBootstrapFailure(error),
        });
        return;
      }
      setState({
        status: "authenticated",
        user: cachedUser,
        bootstrapError: null,
      });
      void verifyCachedSession(cachedUser);
      return;
    }
    await checkSession();
  }, [checkSession, verifyCachedSession]);

  useEffect(() => {
    // The initial state is already "loading"; this only resolves after the
    // cached session lookup / network request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    return subscribeSessionExpired(() => {
      sessionGeneration.current += 1;
      void clearCachedUser();
      setNotice("Your session expired. Sign in again to sync your changes.");
      setState({ status: "unauthenticated", user: null, bootstrapError: null });
    });
  }, []);

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const signIn = useCallback(async (input: LoginInput) => {
    setNotice(null);
    const user = await loginRequest({
      email: input.email.trim(),
      password: input.password,
    });
    await dataStore.prepareUser(user.id);
    await cacheUser(user);
    sessionGeneration.current += 1;
    setState({ status: "authenticated", user, bootstrapError: null });
  }, []);

  const signUp = useCallback(async (input: RegisterInput) => {
    const normalized: RegisterInput = {
      displayName: input.displayName.trim(),
      email: input.email.trim(),
      password: input.password,
    };

    await registerRequest(normalized);

    try {
      const user = await loginRequest({
        email: normalized.email,
        password: normalized.password,
      });
      await dataStore.prepareUser(user.id);
      await cacheUser(user);
      sessionGeneration.current += 1;
      setState({ status: "authenticated", user, bootstrapError: null });
      return { autoSignedIn: true };
    } catch {
      // Registration succeeded, so the account exists even if the follow-up
      // sign-in failed. The login screen lets the user continue from here.
      setNotice("Account created. Sign in to continue.");
      return { autoSignedIn: false };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logoutRequest();
    } catch (error) {
      // Signing out offline still clears the local session; local data stays
      // on the device for the next sign-in.
      if (!(error instanceof ApiError) && !(error instanceof Error)) {
        throw error;
      }
    }
    sessionGeneration.current += 1;
    await clearCachedUser();
    setState({ status: "unauthenticated", user: null, bootstrapError: null });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      notice,
      clearNotice,
      bootstrap,
      signIn,
      signUp,
      signOut,
    }),
    [
      state,
      notice,
      clearNotice,
      bootstrap,
      signIn,
      signUp,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}
