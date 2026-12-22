"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { api } from "@/lib/api";
import { ROLE_LABELS } from "@/shared/grading";
import type { StatCard } from "@/shared/types";

const FEATURES = [
  { title: "Predaja radova", text: "Studenti postavljaju radove (PDF, DOCX, TXT) pre isteka roka." },
  { title: "Provera plagijarizma", text: "Automatska provera preko eksternog API-ja i poredjenje sa radovima kolega." },
  { title: "Ocenjivanje", text: "Profesor unosi poene i komentar; ocena se racuna po skali 5–10." },
];

export default function HomePage() {
  const { status, user } = useAuth();
  const [cards, setCards] = useState<StatCard[]>([]);

  useEffect(() => {
    if (status !== "authenticated") return;
    api.get<{ cards: StatCard[] }>("/api/stats").then((d) => setCards(d.cards)).catch(() => setCards([]));
  }, [status]);

  if (status === "loading") return <p className="text-center text-slate-500">Ucitavanje…</p>;

  if (status === "anonymous" || !user) {
    return (
      <div className="flex flex-col gap-10">
        <section className="rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 px-8 py-16 text-center text-white">
          <h1 className="text-4xl font-bold">UniGrade</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-indigo-100">
            Predaja, provera plagijarizma i ocenjivanje studentskih radova na jednom mestu.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Button href="/login" variant="secondary">Prijava</Button>
          </div>
        </section>
        <section className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} title={f.title}><p className="text-slate-600">{f.text}</p></Card>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold">Dobrodosli, {user.name}</h1>
        <p className="text-slate-500">Uloga: {ROLE_LABELS[user.role]}</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <p className="text-3xl font-bold text-indigo-700">{c.value}</p>
            <p className="text-sm text-slate-500">{c.label}</p>
          </Card>
        ))}
      </section>
      <div className="flex gap-3">
        <Button href="/courses">Pregled predmeta</Button>
        {user.role === "ADMIN" && <Button href="/admin/users" variant="secondary">Upravljanje korisnicima</Button>}
      </div>
    </div>
  );
}
