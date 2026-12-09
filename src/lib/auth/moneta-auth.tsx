"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { PrivyProvider, usePrivy } from "@privy-io/react-auth";

export type MonetaAuthUser = {
  id: string;
  email: string | null;
};

type SupabaseTokenResponse = {
  accessToken: string;
  userId: string;
  expiresAt: number;
};

type MonetaAuthContextValue = {
  configured: boolean;
  ready: boolean;
  authenticated: boolean;
  user: MonetaAuthUser | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  getSupabaseAccessToken: () => Promise<string | null>;
  getSupabaseUserId: () => Promise<string | null>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const unavailableAuth: MonetaAuthContextValue = {
  configured: false,
  ready: true,
  authenticated: false,
  user: null,
  async login() {
    throw new Error("Privy authentication is not configured.");
  },
  async logout() {
    throw new Error("Privy authentication is not configured.");
  },
  async getSupabaseAccessToken() {
    return null;
  },
  async getSupabaseUserId() {
    return null;
  },
};

const MonetaAuthContext =
  createContext<MonetaAuthContextValue>(unavailableAuth);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function nestedString(value: unknown, key: string, nestedKey: string) {
  if (!isRecord(value)) return null;
  const field = value[key];
  if (typeof field === "string") return field;
  if (isRecord(field) && typeof field[nestedKey] === "string") {
    return field[nestedKey];
  }
  return null;
}

function normalizePrivyUser(value: unknown): MonetaAuthUser | null {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  const email =
    nestedString(value, "email", "address") ??
    nestedString(value, "google", "email") ??
    nestedString(value, "apple", "email");
  return { id: value.id, email };
}

function isSupabaseTokenResponse(
  value: unknown,
): value is SupabaseTokenResponse {
  return (
    isRecord(value) &&
    typeof value.accessToken === "string" &&
    value.accessToken.length > 0 &&
    typeof value.userId === "string" &&
    uuidPattern.test(value.userId) &&
    typeof value.expiresAt === "number" &&
    Number.isSafeInteger(value.expiresAt)
  );
}

function PrivyAuthBridge({
  children,
}: {
  children: ReactNode;
}) {
  const {
    ready,
    authenticated,
    user: privyUser,
    getAccessToken,
    login,
    logout,
  } = usePrivy();
  const user = useMemo(() => normalizePrivyUser(privyUser), [privyUser]);
  const cachedSession = useRef<
    (SupabaseTokenResponse & { privyUserId: string }) | null
  >(null);

  useEffect(() => {
    cachedSession.current = null;
  }, [user?.id, authenticated]);

  const getSupabaseSession = useCallback(async () => {
    if (!authenticated || !user) return null;

    const cached = cachedSession.current;
    if (
      cached?.privyUserId === user.id &&
      cached.expiresAt > Date.now() + 30_000
    ) {
      return cached;
    }

    const privyAccessToken = await getAccessToken();
    if (!privyAccessToken) return null;

    const response = await fetch("/api/auth/supabase-token", {
      method: "POST",
      headers: { Authorization: `Bearer ${privyAccessToken}` },
      cache: "no-store",
    });
    const payload: unknown = await response.json();
    if (!response.ok) {
      const message =
        isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : "A Supabase session could not be issued.";
      throw new Error(message);
    }
    if (!isSupabaseTokenResponse(payload) || payload.expiresAt <= Date.now()) {
      throw new Error("The Supabase token response was invalid or expired.");
    }

    const session = { ...payload, privyUserId: user.id };
    cachedSession.current = session;
    return session;
  }, [authenticated, getAccessToken, user]);

  const getSupabaseAccessToken = useCallback(async () => {
    const session = await getSupabaseSession();
    return session?.accessToken ?? null;
  }, [getSupabaseSession]);

  const getSupabaseUserId = useCallback(async () => {
    const session = await getSupabaseSession();
    return session?.userId ?? null;
  }, [getSupabaseSession]);

  const value = useMemo<MonetaAuthContextValue>(
    () => ({
      configured: true,
      ready: ready && (!authenticated || user !== null),
      authenticated,
      user,
      login: async () => {
        await login();
      },
      logout: async () => {
        await logout();
        cachedSession.current = null;
      },
      getSupabaseAccessToken,
      getSupabaseUserId,
    }),
    [
      authenticated,
      getSupabaseAccessToken,
      getSupabaseUserId,
      login,
      logout,
      ready,
      user,
    ],
  );

  return (
    <MonetaAuthContext.Provider value={value}>
      {children}
    </MonetaAuthContext.Provider>
  );
}

export function MonetaAuthProvider({ children }: { children: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim();
  if (!appId) {
    return (
      <MonetaAuthContext.Provider value={unavailableAuth}>
        {children}
      </MonetaAuthContext.Provider>
    );
  }

  return (
    <PrivyProvider appId={appId}>
      <PrivyAuthBridge>{children}</PrivyAuthBridge>
    </PrivyProvider>
  );
}

export function useMonetaAuth() {
  return useContext(MonetaAuthContext);
}
