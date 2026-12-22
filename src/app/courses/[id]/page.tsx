"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AssignmentFormModal from "@/components/AssignmentFormModal";
import CourseFormModal from "@/components/CourseFormModal";
import Countdown from "@/components/Countdown";
import RequireRole from "@/components/RequireRole";
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import TextField from "@/components/ui/TextField";
import { api, ApiClientError, fmtDate } from "@/lib/api";
import type { AssignmentDto, CourseDto, EnrolledStudentDto } from "@/shared/types";

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [course, setCourse] = useState<CourseDto | null>(null);
  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [students, setStudents] = useState<EnrolledStudentDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [studentEmail, setStudentEmail] = useState("");

  const isManager = !!user && !!course && (user.role === "ADMIN" || (user.role === "PROFESOR" && course.professor.id === user.id));
  const canSeeAssignments = isManager || (user?.role === "STUDENT" && !!course?.enrolled);

  const load = useCallback(async () => {
    try {
      const c = await api.get<{ course: CourseDto }>(`/api/courses/${id}`);
      setCourse(c.course);
      const manager = user?.role === "ADMIN" || (user?.role === "PROFESOR" && c.course.professor.id === user.id);
      if (manager || c.course.enrolled) {
        const a = await api.get<{ assignments: AssignmentDto[] }>(`/api/assignments?courseId=${id}`);
        setAssignments(a.assignments);
      } else setAssignments([]);
      if (manager) {
        const s = await api.get<{ students: EnrolledStudentDto[] }>(`/api/courses/${id}/enrollments`);
        setStudents(s.students);
      }
      setError(null);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Greska pri ucitavanju");
    }
  }, [id, user]);

  useEffect(() => {
    if (user) load();
  }, [load, user]);

  async function run(fn: () => Promise<unknown>) {
    setActionError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setActionError(e instanceof ApiClientError ? e.message : "Doslo je do greske");
    }
  }

  const addStudent = () => run(async () => { await api.post(`/api/courses/${id}/enrollments`, { email: studentEmail }); setStudentEmail(""); });
  const removeStudent = (sid: string) => run(() => api.del(`/api/courses/${id}/enrollments/${sid}`));

  async function deleteCourse() {
    try {
      await api.del(`/api/courses/${id}`);
      router.push("/courses");
    } catch (e) {
      setDeleteOpen(false);
      setActionError(e instanceof ApiClientError ? e.message : "Brisanje nije uspelo");
    }
  }

  return (
    <RequireRole>
      {error ? <p className="text-red-600">{error}</p> : !course ? <p className="text-slate-500">Ucitavanje…</p> : (
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">{course.code}{course.semester ? ` · ${course.semester}. semestar` : ""}</p>
              <h1 className="text-3xl font-bold">{course.name}</h1>
              <p className="text-slate-500">Profesor: {course.professor.name}</p>
              {course.description && <p className="mt-3 max-w-2xl text-slate-700">{course.description}</p>}
            </div>
            <div className="flex gap-2">
              {user?.role === "ADMIN" && <>
                <Button variant="secondary" onClick={() => setEditOpen(true)}>Izmeni</Button>
                <Button variant="danger" onClick={() => setDeleteOpen(true)}>Obrisi</Button>
              </>}
            </div>
          </div>
          {actionError && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>}

          {canSeeAssignments ? (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold">Zadaci</h2>
                {isManager && <Button small onClick={() => setAssignmentOpen(true)}>+ Novi zadatak</Button>}
              </div>
              {assignments.length === 0 ? <p className="text-slate-500">Nema zadataka.</p> : (
                <div className="grid gap-4 md:grid-cols-2">
                  {assignments.map((a) => (
                    <Card key={a.id} href={`/assignments/${a.id}`} title={a.title} subtitle={`Rok: ${fmtDate(a.deadline)} · ${a.maxPoints} poena`}
                      footer={<div className="flex items-center justify-between">
                        <Countdown deadline={a.deadline} />
                        {isManager ? <Badge tone="indigo">{a.submissionsCount} radova</Badge>
                          : a.mySubmission ? <StatusBadge status={a.mySubmission.status} /> : <Badge>Nije predato</Badge>}
                      </div>}>
                      <p className="line-clamp-2 text-sm text-slate-600">{a.description ?? ""}</p>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <p className="rounded-md bg-amber-50 px-4 py-3 text-amber-800">Niste upisani na ovaj predmet.</p>
          )}

          {isManager && (
            <section className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold">Upisani studenti ({students.length})</h2>
              <div className="flex max-w-xl items-end gap-2">
                <div className="flex-1">
                  <TextField label="Upis studenta po e-mailu" type="email" value={studentEmail} onChange={(e) => setStudentEmail(e.target.value)} />
                </div>
                <Button onClick={addStudent} disabled={!studentEmail}>Dodaj</Button>
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600"><tr>
                    <th className="px-4 py-2">Ime i prezime</th><th className="px-4 py-2">Indeks</th><th className="px-4 py-2">E-mail</th><th className="px-4 py-2" />
                  </tr></thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className="px-4 py-2">{s.name}</td><td className="px-4 py-2">{s.indexNumber ?? "—"}</td><td className="px-4 py-2">{s.email}</td>
                        <td className="px-4 py-2 text-right"><Button variant="ghost" small onClick={() => removeStudent(s.id)}>Ukloni</Button></td>
                      </tr>
                    ))}
                    {students.length === 0 && <tr><td colSpan={4} className="px-4 py-4 text-center text-slate-500">Nema upisanih studenata.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <AssignmentFormModal open={assignmentOpen} courseId={id} onClose={() => setAssignmentOpen(false)} onSaved={load} />
          <CourseFormModal open={editOpen} isAdmin={user?.role === "ADMIN"} course={course} onClose={() => setEditOpen(false)} onSaved={load} />
          <ConfirmDialog open={deleteOpen} title="Brisanje predmeta" confirmLabel="Obrisi"
            message="Brisanjem predmeta brisu se i svi zadaci, predati radovi i ocene. Ova akcija je nepovratna."
            onConfirm={deleteCourse} onCancel={() => setDeleteOpen(false)} />
        </div>
      )}
    </RequireRole>
  );
}
