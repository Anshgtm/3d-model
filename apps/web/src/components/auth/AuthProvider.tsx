"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserDto } from "@platform/shared-types";
import { authApi } from "@/lib/api-client";

export interface AuthContextValue {
  user: UserDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isError: boolean;
  setUser: (user: UserDto | null) => void;
  refreshUser: () => Promise<UserDto | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => authApi.me(),
    retry: false,
    staleTime: 30_000,
  });

  const user = data?.user ?? null;

  const setUser = useCallback(
    (nextUser: UserDto | null) => {
      queryClient.setQueryData(["auth", "me"], nextUser ? { user: nextUser } : null);
    },
    [queryClient]
  );

  const refreshUser = useCallback(async () => {
    const res = await refetch();
    return res.data?.user ?? null;
  }, [refetch]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      queryClient.setQueryData(["auth", "me"], null);
      queryClient.removeQueries({ queryKey: ["projects"] });
      queryClient.removeQueries({ queryKey: ["generations"] });
      queryClient.removeQueries({ queryKey: ["models"] });
    }
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isError,
      setUser,
      refreshUser,
      logout,
    }),
    [user, isLoading, isError, setUser, refreshUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
