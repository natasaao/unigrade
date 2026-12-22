import { PLAGIARISM_LABELS } from "@/shared/grading";
import type { PlagiarismReportDto, SubmissionDto } from "@/shared/types";

function esc(v: string | number) {
  return String(v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Samostalan HTML dokument izvestaja o plagijarizmu (preuzima se kao fajl)
export function renderReportHtml(sub: SubmissionDto, report: PlagiarismReportDto) {
  const color = report.level === "HIGH" ? "#dc2626" : report.level === "MEDIUM" ? "#d97706" : "#16a34a";
  const sources = report.sources.length
    ? report.sources.map((s) => `<tr><td>${esc(s.title)}<br><small>${esc(s.url)}</small></td><td>${s.score}%</td><td>${s.words}</td></tr>`).join("")
    : `<tr><td colspan="3">Nema pronadjenih eksternih izvora.</td></tr>`;
  const matches = report.internalMatches.length
    ? report.internalMatches.map((m) => `<tr><td>${esc(m.studentName)}</td><td>${m.similarity}%</td></tr>`).join("")
    : `<tr><td colspan="2">Nema znacajnog poklapanja sa radovima drugih studenata.</td></tr>`;

  return `<!doctype html>
<html lang="sr"><head><meta charset="utf-8"><title>Izvestaj o plagijarizmu - ${esc(sub.fileName)}</title>
<style>
body{font-family:Arial,sans-serif;max-width:800px;margin:2rem auto;color:#111}
h1{font-size:1.5rem} table{width:100%;border-collapse:collapse;margin:1rem 0}
td,th{border:1px solid #ccc;padding:.5rem;text-align:left;font-size:.9rem}
.score{font-size:2.5rem;font-weight:bold;color:${color}}
</style></head><body>
<h1>Izvestaj o plagijarizmu</h1>
<p><b>Student:</b> ${esc(sub.student.name)} ${sub.student.indexNumber ? `(${esc(sub.student.indexNumber)})` : ""}<br>
<b>Predmet:</b> ${esc(sub.courseName)}<br><b>Zadatak:</b> ${esc(sub.assignmentTitle)}<br>
<b>Fajl:</b> ${esc(sub.fileName)}<br><b>Predato:</b> ${new Date(sub.submittedAt).toLocaleString("sr-RS")}</p>
<p class="score">${report.score}%</p>
<p>${esc(PLAGIARISM_LABELS[report.level])} &middot; Provera: ${esc(report.provider)} &middot; Broj reci: ${report.wordCount}<br>
Generisano: ${new Date(report.createdAt).toLocaleString("sr-RS")}</p>
<h2>Eksterni izvori</h2>
<table><tr><th>Izvor</th><th>Podudaranje</th><th>Reci</th></tr>${sources}</table>
<h2>Poredjenje sa radovima drugih studenata</h2>
<table><tr><th>Student</th><th>Podudaranje</th></tr>${matches}</table>
<p><small>Izvestaj je automatski generisan i sluzi kao pomocno sredstvo profesoru; konacnu procenu donosi profesor.</small></p>
</body></html>`;
}
