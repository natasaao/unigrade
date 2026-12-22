export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { grades, plagiarismReports, submissions } from "@/db/schema";
import { ApiError, handle, readJson } from "@/lib/http";
import { requireUser } from "@/lib/guard";
import { markFromPercent, percentOf } from "@/shared/grading";
import { loadSubmissionAccess } from "@/lib/submissionAccess";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({
  points: z.coerce.number().int("Poeni moraju biti ceo broj").min(0, "Poeni ne mogu biti negativni"),
  comment: z.string().trim().max(2000).optional(),
});

// Unos ili izmena ocene (upsert) - samo profesor predmeta / admin
export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  const access = await loadSubmissionAccess(id, me);
  if (!access.isManager) throw new ApiError(403, "Nemate pravo ocenjivanja");

  const body = schema.parse(await readJson(req));
  if (body.points > access.maxPoints) {
    throw new ApiError(400, `Poeni ne mogu biti veci od ${access.maxPoints}`);
  }

  const values = { submissionId: id, points: body.points, comment: body.comment || null, gradedBy: me.id };
  await db
    .insert(grades)
    .values(values)
    .onConflictDoUpdate({ target: grades.submissionId, set: { ...values, gradedAt: new Date() } });
  await db.update(submissions).set({ status: "GRADED" }).where(eq(submissions.id, id));

  const percent = percentOf(body.points, access.maxPoints);
  return NextResponse.json({ grade: { points: body.points, percent, mark: markFromPercent(percent) } });
});

// Brisanje ocene
export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  const access = await loadSubmissionAccess(id, me);
  if (!access.isManager) throw new ApiError(403, "Nemate pravo ocenjivanja");

  await db.delete(grades).where(eq(grades.submissionId, id));
  const [report] = await db.select({ id: plagiarismReports.id }).from(plagiarismReports).where(eq(plagiarismReports.submissionId, id));
  await db.update(submissions).set({ status: report ? "CHECKED" : "SUBMITTED" }).where(eq(submissions.id, id));
  return NextResponse.json({ ok: true });
});
