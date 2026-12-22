import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { assignments, plagiarismReports, submissions, users } from "@/db/schema";
import { containment, shingles, tokenize } from "@/lib/similarity";
import type { InternalMatchDto, PlagiarismSourceDto } from "@/shared/types";

const API_URL = process.env.PLAGIARISM_API_URL ?? "https://api.gowinston.ai/v2/plagiarism";
const API_KEY = process.env.PLAGIARISM_API_KEY;
const INTERNAL_THRESHOLD = 10; // % ispod kojeg se poklapanje ne prikazuje

type ExternalResult = { score: number; sources: PlagiarismSourceDto[] };

// Eksterni API: Winston AI Plagiarism API (POST /v2/plagiarism, Bearer autentifikacija)
async function checkExternal(text: string): Promise<ExternalResult | null> {
  if (!API_KEY) return null;
  if (text.length < 100) return null; // API trazi najmanje 100 karaktera

  const res = await fetch(API_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ text: text.slice(0, 120_000), language: "auto", country: "us" }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) {
    throw new Error(`Plagiarism API vratio status ${res.status}`);
  }
  const data = (await res.json()) as {
    result?: { score?: number };
    sources?: { url: string; title?: string; score?: number; plagiarismWords?: number }[];
  };

  return {
    score: Math.min(100, Math.max(0, data.result?.score ?? 0)),
    sources: (data.sources ?? []).slice(0, 10).map((s) => ({
      url: s.url,
      title: s.title ?? s.url,
      score: s.score ?? 0,
      words: s.plagiarismWords ?? 0,
    })),
  };
}

// Interno poredjenje sa radovima drugih studenata na istom predmetu
async function checkInternal(submissionId: string, text: string): Promise<{ score: number; matches: InternalMatchDto[] }> {
  const [current] = await db
    .select({ studentId: submissions.studentId, courseId: assignments.courseId })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(submissions.id, submissionId));
  if (!current) return { score: 0, matches: [] };

  const others = await db
    .select({ id: submissions.id, text: submissions.extractedText, studentName: users.name })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .innerJoin(users, eq(users.id, submissions.studentId))
    .where(
      and(
        eq(assignments.courseId, current.courseId),
        ne(submissions.studentId, current.studentId),
      ),
    );

  const mine = shingles(tokenize(text));
  const matches: InternalMatchDto[] = [];
  for (const o of others) {
    if (!o.text) continue;
    const similarity = containment(mine, shingles(tokenize(o.text)));
    if (similarity >= INTERNAL_THRESHOLD) {
      matches.push({ submissionId: o.id, studentName: o.studentName, similarity });
    }
  }
  matches.sort((a, b) => b.similarity - a.similarity);
  return { score: matches[0]?.similarity ?? 0, matches: matches.slice(0, 10) };
}

// Pokrece proveru, cuva izvestaj (upsert) i azurira status rada
export async function runPlagiarismCheck(submissionId: string) {
  const [sub] = await db
    .select({ text: submissions.extractedText, status: submissions.status })
    .from(submissions)
    .where(eq(submissions.id, submissionId));
  const text = sub?.text ?? "";
  const wordCount = tokenize(text).length;

  const internal = await checkInternal(submissionId, text);

  let external: ExternalResult | null = null;
  try {
    external = await checkExternal(text);
  } catch (e) {
    console.error("Eksterni API za plagijarizam nije dostupan:", e);
  }

  const score = Math.max(internal.score, external?.score ?? 0);
  const provider = external ? "winston-ai+internal" : "internal";

  const values = {
    submissionId,
    score,
    provider,
    wordCount,
    sources: external?.sources ?? [],
    internalMatches: internal.matches,
  };

  const [report] = await db
    .insert(plagiarismReports)
    .values(values)
    .onConflictDoUpdate({
      target: plagiarismReports.submissionId,
      set: { ...values, createdAt: new Date() },
    })
    .returning();

  if (sub?.status === "SUBMITTED") {
    await db.update(submissions).set({ status: "CHECKED" }).where(eq(submissions.id, submissionId));
  }
  return report;
}
