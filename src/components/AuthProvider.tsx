"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { UserDto } from "@/shared/types";

type Status = "loading" | "authenticated" | "anonymous";
type Ctx = { status: Status; user: UserDto | null; refresh: () => Promise<void>; logout: () => Promise<void> };

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserDto | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ user: UserDto | null }>("/api/auth/me");
      setUser(data.user);
      setStatus(data.user ? "authenticated" : "anonymous");
    } catch {
      setUser(null);
      setStatus("anonymous");
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Dok lozinka nije promenjena, korisnik se uvek vraca na stranicu za promenu lozinke
  useEffect(() => {
    if (user?.mustChangePassword && pathname !== "/change-password") router.replace("/change-password");
  }, [user, pathname, router]);

  const logout = useCallback(async () => {
    await api.post("/api/auth/logout");
    setUser(null);
    setStatus("anonymous");
    router.push("/login");
    router.refresh();
  }, [router]);

  const value = useMemo(() => ({ status, user, refresh, logout }), [status, user, refresh, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
