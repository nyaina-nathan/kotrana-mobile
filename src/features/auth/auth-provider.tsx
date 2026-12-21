import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { getBootstrapFailure } from "@/features/auth/validation";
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: "loading",
    user: null,
    bootstrapError: null,
  });
  const [notice, setNotice] = useState<string | null>(null);

  const checkSession = useCallback(async () => {
    try {
      const user = await getCurrentUser();
      setState({ status: "authenticated", user, bootstrapError: null });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setState({ status: "unauthenticated", user: null, bootstrapError: null });
        return;
      }
      setState({
        status: "error",
        user: null,
        bootstrapError: getBootstrapFailure(error),
      });
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setState({ status: "loading", user: null, bootstrapError: null });
    await checkSession();
  }, [checkSession]);

  useEffect(() => {
    // The initial state is already "loading"; this only resolves after the
    // network request settles, so it cannot cause a synchronous render loop.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void checkSession();
  }, [checkSession]);

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const signIn = useCallback(async (input: LoginInput) => {
    setNotice(null);
    const user = await loginRequest({
      email: input.email.trim(),
      password: input.password,
    });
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
      if (error instanceof ApiError && error.status === 401) {
        setState({ status: "unauthenticated", user: null, bootstrapError: null });
        return;
      }
      throw error;
    }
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
