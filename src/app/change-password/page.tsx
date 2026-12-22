"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";
import { api, ApiClientError } from "@/lib/api";

// Promena lozinke; obavezna pri prvoj prijavi (dok je lozinka genericka)
export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const forced = !!user?.mustChangePassword;

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    if (next.length < 8) return setError("Nova lozinka mora imati bar 8 karaktera");
    if (next !== confirm) return setError("Nova lozinka i potvrda se ne poklapaju");

    setLoading(true);
    try {
      await api.put("/api/auth/change-password", { currentPassword: current, newPassword: next });
      await refresh();
      router.push("/");
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Doslo je do greske");
    } finally {
      setLoading(false);
    }
  }

  return (
    <RequireRole>
      <form onSubmit={onSubmit} noValidate className="mx-auto flex max-w-md flex-col gap-4 rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Promena lozinke</h1>
        {forced && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Prijavljeni ste sa generickom lozinkom. Pre nastavka rada morate postaviti sopstvenu lozinku.
          </p>
        )}
        <TextField label="Trenutna lozinka" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <TextField label="Nova lozinka" type="password" value={next} onChange={(e) => setNext(e.target.value)} hint="Najmanje 8 karaktera" />
        <TextField label="Potvrda nove lozinke" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <Button type="submit" loading={loading}>Sacuvaj lozinku</Button>
      </form>
    </RequireRole>
  );
}
