"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import PlagiarismMeter from "@/components/PlagiarismMeter";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import Button from "@/components/ui/Button";
import { api, ApiClientError, fmtDate } from "@/lib/api";
import { PLAGIARISM_LABELS } from "@/shared/grading";
import type { PlagiarismReportDto, SubmissionDto } from "@/shared/types";

// Stranica pogodna za stampu / cuvanje u PDF (Ctrl+P)
export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [sub, setSub] = useState<SubmissionDto | null>(null);
  const [report, setReport] = useState<PlagiarismReportDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      api.get<{ submission: SubmissionDto }>(`/api/submissions/${id}`),
      api.get<{ report: PlagiarismReportDto }>(`/api/submissions/${id}/plagiarism`),
    ])
      .then(([s, r]) => { setSub(s.submission); setReport(r.report); })
      .catch((e) => setError(e instanceof ApiClientError ? e.message : "Greska pri ucitavanju"));
  }, [id, user]);

  return (
    <RequireRole roles={["ADMIN", "PROFESOR"]}>
      {error ? <p className="text-red-600">{error}</p> : !sub || !report ? <p className="text-slate-500">Ucitavanje…</p> : (
        <article className="mx-auto max-w-3xl rounded-lg border border-slate-200 bg-white p-8 print:border-0 print:p-0">
          <div className="mb-6 flex items-center justify-between print:hidden">
            <h1 className="text-2xl font-bold">Izvestaj o plagijarizmu</h1>
            <Button onClick={() => window.print()}>Stampaj / sacuvaj kao PDF</Button>
          </div>
          <h1 className="hidden text-2xl font-bold print:block">Izvestaj o plagijarizmu</h1>

          <p className="mt-2 text-sm leading-6">
            <b>Student:</b> {sub.student.name} {sub.student.indexNumber && `(${sub.student.indexNumber})`}<br />
            <b>Predmet:</b> {sub.courseName}<br />
            <b>Zadatak:</b> {sub.assignmentTitle}<br />
            <b>Fajl:</b> {sub.fileName}<br />
            <b>Predato:</b> {fmtDate(sub.submittedAt)}
          </p>

          <div className="my-6"><PlagiarismMeter score={report.score} /></div>
          <p className="text-sm text-slate-600">
            {PLAGIARISM_LABELS[report.level]} · provera: {report.provider} · {report.wordCount} reci · generisano {fmtDate(report.createdAt)}
          </p>

          <h2 className="mt-8 text-lg font-semibold">Eksterni izvori</h2>
          <table className="mt-2 w-full border-collapse text-sm">
            <thead><tr className="bg-slate-50 text-left"><th className="border p-2">Izvor</th><th className="border p-2">Podudaranje</th><th className="border p-2">Reci</th></tr></thead>
            <tbody>
              {report.sources.map((s) => (
                <tr key={s.url}><td className="border p-2">{s.title}<br /><span className="text-xs text-slate-500">{s.url}</span></td><td className="border p-2">{s.score}%</td><td className="border p-2">{s.words}</td></tr>
              ))}
              {report.sources.length === 0 && <tr><td colSpan={3} className="border p-2 text-slate-500">Nema pronadjenih eksternih izvora.</td></tr>}
            </tbody>
          </table>

          <h2 className="mt-8 text-lg font-semibold">Poredjenje sa radovima drugih studenata</h2>
          <table className="mt-2 w-full border-collapse text-sm">
            <thead><tr className="bg-slate-50 text-left"><th className="border p-2">Student</th><th className="border p-2">Podudaranje</th></tr></thead>
            <tbody>
              {report.internalMatches.map((m) => (
                <tr key={m.submissionId}><td className="border p-2">{m.studentName}</td><td className="border p-2">{m.similarity}%</td></tr>
              ))}
              {report.internalMatches.length === 0 && <tr><td colSpan={2} className="border p-2 text-slate-500">Nema znacajnog poklapanja.</td></tr>}
            </tbody>
          </table>
          <p className="mt-8 text-xs text-slate-500">Izvestaj je pomocno sredstvo; konacnu procenu originalnosti rada donosi profesor.</p>
        </article>
      )}
    </RequireRole>
  );
}
