"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import { useAuth } from "./AuthProvider";
import { api, ApiClientError } from "@/lib/api";

type Errors = Partial<Record<"email" | "password", string>>;

// Forma za prijavu (nalozi se dodeljuju administratorski, nema samoregistracije)
export default function AuthForm() {
  const router = useRouter();
  const { refresh } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validate(): Errors {
    const e: Errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Unesite ispravan e-mail";
    if (password.length < 1) e.password = "Unesite lozinku";
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length > 0) return;

    setLoading(true);
    try {
      await api.post("/api/auth/login", { email, password });
      await refresh();
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") ? next : "/");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message);
        if (err.details) setErrors({ email: err.details.email?.[0], password: err.details.password?.[0] });
      } else setFormError("Doslo je do greske");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto flex max-w-md flex-col gap-4 rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold">Prijava</h1>
      <TextField label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <TextField label="Lozinka" type="password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
      {formError && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
      <Button type="submit" loading={loading}>Prijavi se</Button>
      <p className="text-center text-sm text-slate-600">
        Nalog dobijate od fakulteta. Pri prvoj prijavi koristite genericku lozinku i odmah je promenite.
      </p>
    </form>
  );
}
