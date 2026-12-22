"use client";

import { useCallback, useEffect, useState } from "react";
import CourseFormModal from "@/components/CourseFormModal";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import TextField from "@/components/ui/TextField";
import { api } from "@/lib/api";
import type { CourseDto } from "@/shared/types";

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseDto[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      const d = await api.get<{ courses: CourseDto[] }>(`/api/courses?${params}`);
      setCourses(d.courses);
      setError(null);
    } catch {
      setError("Predmeti nisu ucitani");
    } finally {
      setLoading(false);
    }
  }, [search]);

  // Pretraga sa debounce-om od 300 ms (server-side filtriranje)
  useEffect(() => {
    if (!user) return;
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load, user]);

  const canCreate = user?.role === "ADMIN"; // predmete kreira samo administrator

  return (
    <RequireRole>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-bold">Predmeti</h1>
          {canCreate && <Button onClick={() => setCreateOpen(true)}>+ Novi predmet</Button>}
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full max-w-sm">
            <TextField label="Pretraga" placeholder="Naziv ili sifra predmeta…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {error && <p className="text-red-600">{error}</p>}
        {loading ? <p className="text-slate-500">Ucitavanje…</p> : courses.length === 0 ? (
          <p className="text-center text-slate-500">Nema predmeta za zadati filter.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <Card key={c.id} href={`/courses/${c.id}`} title={c.name} subtitle={`${c.code} · ${c.professor.name}`}
                footer={<span>{c.studentsCount} studenata · {c.assignmentsCount} zadataka</span>}>
                <p className="line-clamp-2 text-sm text-slate-600">{c.description ?? "Bez opisa"}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
      <CourseFormModal open={createOpen} isAdmin={user?.role === "ADMIN"} onClose={() => setCreateOpen(false)} onSaved={load} />
    </RequireRole>
  );
}
