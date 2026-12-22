export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assignments, courses, submissions, users } from "@/db/schema";
import { ApiError, handle, pgCode, readJson } from "@/lib/http";
import { assertReadCourse, loadCourse, requireUser } from "@/lib/guard";
import { courseSelect, toCourseDto } from "@/lib/courses";
import { removeFiles } from "@/lib/upload";

type Ctx = { params: Promise<{ id: string }> };

// Detalji predmeta: admin, profesor predmeta ili upisani student
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const { id } = await params;
  await assertReadCourse(me, await loadCourse(id));
  const [row] = await courseSelect(me.id).where(eq(courses.id, id));
  if (!row) throw new ApiError(404, "Predmet nije pronadjen");
  return NextResponse.json({ course: toCourseDto(row) });
});

const updateSchema = z.object({
  code: z.string().trim().min(2).max(20).optional(),
  name: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  semester: z.string().trim().max(20).nullable().optional(),
  professorId: z.string().uuid().optional(),
});

export const PUT = handle(async (req: Request, { params }: Ctx) => {
  await requireUser("ADMIN");
  const { id } = await params;
  await loadCourse(id);
  const body = updateSchema.parse(await readJson(req));

  if (body.professorId) {
    const [prof] = await db.select({ role: users.role }).from(users).where(eq(users.id, body.professorId));
    if (!prof || prof.role !== "PROFESOR") throw new ApiError(400, "Izabrani korisnik nije profesor");
  }

  try {
    await db.update(courses).set({ ...body, code: body.code?.toUpperCase() }).where(eq(courses.id, id));
  } catch (e) {
    if (pgCode(e) === "23505") throw new ApiError(409, "Predmet sa ovom sifrom vec postoji");
    throw e;
  }
  return NextResponse.json({ ok: true });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  await requireUser("ADMIN");
  const { id } = await params;
  await loadCourse(id);

  const files = await db
    .select({ n: submissions.storedName })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(assignments.courseId, id));

  await db.delete(courses).where(eq(courses.id, id));
  await removeFiles(files.map((f) => f.n));
  return NextResponse.json({ ok: true });
});
