"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import type { Role } from "@/shared/types";

// Cuvar stranice: preusmerava neprijavljene na /login, a korisnike bez prave role blokira
export default function RequireRole({ roles, children }: { roles?: Role[]; children?: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "anonymous") router.replace("/login");
  }, [status, router]);

  if (status === "loading" || status === "anonymous") {
    return <p className="p-8 text-center text-slate-500">Ucitavanje…</p>;
  }
  if (roles && user && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-2xl font-semibold">Zabranjen pristup</h1>
        <p className="mt-2 text-slate-600">Nemate dozvolu za pregled ove stranice.</p>
      </div>
    );
  }
  return <>{children}</>;
}
