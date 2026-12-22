"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Countdown from "@/components/Countdown";
import FileDropzone from "@/components/FileDropzone";
import GradeForm from "@/components/GradeForm";
import PlagiarismMeter from "@/components/PlagiarismMeter";
import RequireRole from "@/components/RequireRole";
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import TextField from "@/components/ui/TextField";
import { api, ApiClientError, fmtDate, fmtSize } from "@/lib/api";
import type { AssignmentDetailDto, SubmissionDto } from "@/shared/types";

type SortKey = "date" | "plagiarism" | "name";

export default function AssignmentPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [assignment, setAssignment] = useState<AssignmentDetailDto | null>(null);
  const [subs, setSubs] = useState<SubmissionDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  // upload (student)
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  // filtriranje / sortiranje / ocenjivanje (profesor)
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [gradeTarget, setGradeTarget] = useState<SubmissionDto | null>(null);
  const [nameFilter, setNameFilter] = useState("");

  const isManager = !!user && !!assignment &&
    (user.role === "ADMIN" || (user.role === "PROFESOR" && assignment.course.professorId === user.id));

  const load = useCallback(async () => {
    try {
      const a = await api.get<{ assignment: AssignmentDetailDto }>(`/api/assignments/${id}`);
      setAssignment(a.assignment);
      const s = await api.get<{ submissions: SubmissionDto[] }>(`/api/submissions?assignmentId=${id}`);
      setSubs(s.submissions);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Greska pri ucitavanju");
    }
  }, [id]);

  useEffect(() => {
    if (user) load();
  }, [load, user]);

  async function upload() {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const form = new FormData();
      form.append("assignmentId", id);
      form.append("file", file);
      if (note.trim()) form.append("note", note.trim());
      await api.upload("/api/submissions", form);
      setFile(null);
      setNote("");
      await load();
    } catch (e) {
      setUploadError(e instanceof ApiClientError ? e.message : "Upload nije uspeo");
    } finally {
      setUploading(false);
    }
  }

  async function withdraw() {
    const mine = subs[0];
    if (!mine) return;
    try {
      await api.del(`/api/submissions/${mine.id}`);
      setWithdrawOpen(false);
      await load();
    } catch (e) {
      setWithdrawOpen(false);
      setUploadError(e instanceof ApiClientError ? e.message : "Povlacenje nije uspelo");
    }
  }

  const visible = useMemo(() => {
    let list = subs;
    if (statusFilter !== "ALL") list = list.filter((s) => s.status === statusFilter);
    if (nameFilter.trim()) list = list.filter((s) => s.student.name.toLowerCase().includes(nameFilter.trim().toLowerCase()));
    return [...list].sort((a, b) => {
      if (sortKey === "plagiarism") return (b.plagiarismScore ?? -1) - (a.plagiarismScore ?? -1);
      if (sortKey === "name") return a.student.name.localeCompare(b.student.name);
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
  }, [subs, statusFilter, sortKey, nameFilter]);

  const mine = user?.role === "STUDENT" ? subs[0] : undefined;
  const expired = assignment ? new Date(assignment.deadline).getTime() < Date.now() : false;

  return (
    <RequireRole>
      {error ? <p className="text-red-600">{error}</p> : !assignment ? <p className="text-slate-500">Ucitavanje…</p> : (
        <div className="flex flex-col gap-8">
          <div>
            <Link href={`/courses/${assignment.course.id}`} className="text-sm text-indigo-600 hover:underline">
              ← {assignment.course.code} · {assignment.course.name}
            </Link>
            <h1 className="mt-1 text-3xl font-bold">{assignment.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span>Rok: {fmtDate(assignment.deadline)}</span>
              <span>Maks. poena: {assignment.maxPoints}</span>
              <Countdown deadline={assignment.deadline} />
            </div>
            {assignment.description && <p className="mt-4 max-w-3xl whitespace-pre-line text-slate-700">{assignment.description}</p>}
          </div>

          {user?.role === "STUDENT" && (
            mine ? (
              <Card title="Vas rad" subtitle={`Predato: ${fmtDate(mine.submittedAt)}`}
                actions={<StatusBadge status={mine.status} />}>
                <p className="text-slate-800">{mine.fileName} <span className="text-sm text-slate-500">({fmtSize(mine.fileSize)})</span></p>
                {mine.note && <p className="mt-1 text-sm text-slate-600">Napomena: {mine.note}</p>}
                {mine.grade && (
                  <div className="mt-4 rounded-md bg-green-50 p-4">
                    <p className="text-lg font-semibold text-green-800">
                      {mine.grade.points}/{mine.maxPoints} ({mine.grade.percent}%) — ocena {mine.grade.mark}
                    </p>
                    {mine.grade.comment && <p className="mt-1 text-sm text-green-900">Komentar: {mine.grade.comment}</p>}
                  </div>
                )}
                <div className="mt-4 flex gap-2">
                  <Button variant="secondary" small href={`/api/submissions/${mine.id}/file`}>Preuzmi fajl</Button>
                  {mine.status !== "GRADED" && <Button variant="danger" small onClick={() => setWithdrawOpen(true)}>Povuci rad</Button>}
                </div>
                {uploadError && <p className="mt-2 text-sm text-red-600">{uploadError}</p>}
              </Card>
            ) : expired ? (
              <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">Rok za predaju je istekao.</p>
            ) : (
              <Card title="Predaja rada">
                <div className="flex flex-col gap-4">
                  <FileDropzone file={file} onChange={setFile} />
                  <TextField label="Napomena (opciono)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
                  {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}
                  <Button onClick={upload} loading={uploading} disabled={!file}>Predaj rad</Button>
                </div>
              </Card>
            )
          )}

          {isManager && (
            <section className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold">Predati radovi ({subs.length})</h2>
              <div className="flex flex-wrap items-end gap-4">
                <TextField label="Student" placeholder="Pretraga po imenu…" value={nameFilter} onChange={(e) => setNameFilter(e.target.value)} />
                <Select label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                  options={[{ value: "ALL", label: "Svi" }, { value: "SUBMITTED", label: "Predato" }, { value: "CHECKED", label: "Provereno" }, { value: "GRADED", label: "Ocenjeno" }]} />
                <Select label="Sortiranje" value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)}
                  options={[{ value: "date", label: "Najnovije" }, { value: "plagiarism", label: "Plagijarizam (opadajuce)" }, { value: "name", label: "Ime studenta" }]} />
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600"><tr>
                    <th className="px-4 py-2">Student</th><th className="px-4 py-2">Predato</th><th className="px-4 py-2">Plagijarizam</th>
                    <th className="px-4 py-2">Status</th><th className="px-4 py-2">Ocena</th><th className="px-4 py-2" />
                  </tr></thead>
                  <tbody>
                    {visible.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className="px-4 py-2">{s.student.name}<br /><span className="text-xs text-slate-500">{s.student.indexNumber ?? ""}</span></td>
                        <td className="px-4 py-2">{fmtDate(s.submittedAt)}</td>
                        <td className="px-4 py-2"><PlagiarismMeter score={s.plagiarismScore} compact /></td>
                        <td className="px-4 py-2"><StatusBadge status={s.status} /></td>
                        <td className="px-4 py-2">{s.grade ? `${s.grade.points}/${s.maxPoints} (${s.grade.mark})` : "—"}</td>
                        <td className="flex justify-end gap-2 px-4 py-2">
                          <Button variant="secondary" small href={`/submissions/${s.id}`}>Detalji</Button>
                          <Button small onClick={() => setGradeTarget(s)}>{s.grade ? "Izmeni ocenu" : "Oceni"}</Button>
                        </td>
                      </tr>
                    ))}
                    {visible.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">Nema radova za zadati filter.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <Modal open={!!gradeTarget} onClose={() => setGradeTarget(null)} title={gradeTarget ? `Ocenjivanje: ${gradeTarget.student.name}` : ""}>
            {gradeTarget && (
              <GradeForm submissionId={gradeTarget.id} maxPoints={gradeTarget.maxPoints} grade={gradeTarget.grade}
                onSaved={() => { setGradeTarget(null); load(); }} />
            )}
          </Modal>
          <ConfirmDialog open={withdrawOpen} title="Povlacenje rada" confirmLabel="Povuci rad"
            message="Da li ste sigurni da zelite da povucete predati rad? Mozete ga predati ponovo do isteka roka."
            onConfirm={withdraw} onCancel={() => setWithdrawOpen(false)} />
        </div>
      )}
    </RequireRole>
  );
}
