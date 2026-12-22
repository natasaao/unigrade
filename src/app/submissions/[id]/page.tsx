"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import GradeForm from "@/components/GradeForm";
import PlagiarismMeter from "@/components/PlagiarismMeter";
import RequireRole from "@/components/RequireRole";
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { api, ApiClientError, fmtDate, fmtSize } from "@/lib/api";
import { PLAGIARISM_LABELS } from "@/shared/grading";
import type { PlagiarismReportDto, SubmissionDto } from "@/shared/types";

export default function SubmissionPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [sub, setSub] = useState<SubmissionDto | null>(null);
  const [report, setReport] = useState<PlagiarismReportDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await api.get<{ submission: SubmissionDto }>(`/api/submissions/${id}`);
      setSub(s.submission);
      if (user && user.role !== "STUDENT") {
        try {
          const r = await api.get<{ report: PlagiarismReportDto }>(`/api/submissions/${id}/plagiarism`);
          setReport(r.report);
        } catch {
          setReport(null); // provera jos nije izvrsena
        }
      }
      setError(null);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Greska pri ucitavanju");
    }
  }, [id, user]);

  useEffect(() => {
    if (user) load();
  }, [load, user]);

  async function recheck() {
    setChecking(true);
    try {
      const r = await api.post<{ report: PlagiarismReportDto }>(`/api/submissions/${id}/plagiarism`);
      setReport(r.report);
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Provera nije uspela");
    } finally {
      setChecking(false);
    }
  }

  const isManager = user?.role === "ADMIN" || user?.role === "PROFESOR";

  return (
    <RequireRole>
      {error ? <p className="text-red-600">{error}</p> : !sub ? <p className="text-slate-500">Ucitavanje…</p> : (
        <div className="flex flex-col gap-6">
          <div>
            <Link href={`/assignments/${sub.assignmentId}`} className="text-sm text-indigo-600 hover:underline">← {sub.assignmentTitle}</Link>
            <h1 className="mt-1 text-3xl font-bold">{sub.student.name}</h1>
            <p className="text-slate-500">{sub.courseName} · {sub.student.indexNumber ?? "bez indeksa"}</p>
          </div>

          <Card title="Podaci o radu" actions={<StatusBadge status={sub.status} />}>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Fajl</dt><dd>{sub.fileName} ({fmtSize(sub.fileSize)})</dd></div>
              <div><dt className="text-slate-500">Predato</dt><dd>{fmtDate(sub.submittedAt)}</dd></div>
              {sub.note && <div className="sm:col-span-2"><dt className="text-slate-500">Napomena studenta</dt><dd>{sub.note}</dd></div>}
            </dl>
            <div className="mt-4"><Button variant="secondary" small href={`/api/submissions/${sub.id}/file`}>Preuzmi fajl</Button></div>
          </Card>

          {isManager && (
            <>
              <Card title="Izvestaj o plagijarizmu"
                actions={<Button small variant="secondary" loading={checking} onClick={recheck}>{report ? "Ponovi proveru" : "Pokreni proveru"}</Button>}>
                {!report ? <p className="text-slate-500">Provera jos nije izvrsena.</p> : (
                  <div className="flex flex-col gap-5">
                    <div>
                      <PlagiarismMeter score={report.score} />
                      <p className="mt-2 text-xs text-slate-500">
                        {PLAGIARISM_LABELS[report.level]} · provera: {report.provider} · {report.wordCount} reci · {fmtDate(report.createdAt)}
                      </p>
                    </div>

                    <div>
                      <h3 className="mb-2 font-semibold">Poklapanje sa radovima drugih studenata</h3>
                      {report.internalMatches.length === 0 ? <p className="text-sm text-slate-500">Nema znacajnog poklapanja.</p> : (
                        <ul className="flex flex-col gap-1 text-sm">
                          {report.internalMatches.map((m) => (
                            <li key={m.submissionId} className="flex items-center justify-between rounded bg-slate-50 px-3 py-2">
                              <Link className="text-indigo-600 hover:underline" href={`/submissions/${m.submissionId}`}>{m.studentName}</Link>
                              <span className="font-medium">{m.similarity}%</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <h3 className="mb-2 font-semibold">Eksterni izvori</h3>
                      {report.sources.length === 0 ? <p className="text-sm text-slate-500">Nema pronadjenih eksternih izvora.</p> : (
                        <ul className="flex flex-col gap-1 text-sm">
                          {report.sources.map((s) => (
                            <li key={s.url} className="flex items-center justify-between gap-3 rounded bg-slate-50 px-3 py-2">
                              <a className="truncate text-indigo-600 hover:underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                              <span className="shrink-0 font-medium">{s.score}%</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button small href={`/submissions/${sub.id}/report`}>Pogledaj / stampaj izvestaj</Button>
                      <Button small variant="secondary" href={`/api/submissions/${sub.id}/plagiarism/report`}>Preuzmi HTML izvestaj</Button>
                    </div>
                  </div>
                )}
              </Card>

              <Card title="Ocenjivanje">
                <GradeForm key={sub.grade?.gradedAt ?? "new"} submissionId={sub.id} maxPoints={sub.maxPoints} grade={sub.grade} onSaved={load} />
              </Card>
            </>
          )}

          {!isManager && sub.grade && (
            <Card title="Ocena">
              <p className="text-lg font-semibold">{sub.grade.points}/{sub.maxPoints} ({sub.grade.percent}%) — ocena {sub.grade.mark}</p>
              {sub.grade.comment && <p className="mt-1 text-slate-600">{sub.grade.comment}</p>}
            </Card>
          )}
        </div>
      )}
    </RequireRole>
  );
}
