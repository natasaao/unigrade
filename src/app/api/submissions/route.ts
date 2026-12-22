export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { assignments, courses, submissions } from "@/db/schema";
import { ApiError, handle, pgCode } from "@/lib/http";
import { assertManageCourse, isEnrolled, requireUser } from "@/lib/guard";
import { querySubmissions } from "@/lib/queries";
import { extractText, mimeFor, removeFiles, saveFile, validateFile } from "@/lib/upload";
import { runPlagiarismCheck } from "@/lib/plagiarism";

// GET /api/submissions?assignmentId=...
// Profesor/admin vide sve radove zadatka, student samo svoj (bez podataka o plagijarizmu)
export const GET = handle(async (req: NextRequest) => {
  const me = await requireUser();
  const assignmentId = req.nextUrl.searchParams.get("assignmentId");
  if (!assignmentId) throw new ApiError(400, "Parametar assignmentId je obavezan");

  const [a] = await db
    .select({ courseId: assignments.courseId, professorId: courses.professorId })
    .from(assignments)
    .innerJoin(courses, eq(courses.id, assignments.courseId))
    .where(eq(assignments.id, assignmentId));
  if (!a) throw new ApiError(404, "Zadatak nije pronadjen");

  if (me.role === "STUDENT") {
    const rows = await querySubmissions(
      and(eq(submissions.assignmentId, assignmentId), eq(submissions.studentId, me.id)),
      { showPlagiarism: false },
    );
    return NextResponse.json({ submissions: rows });
  }

  assertManageCourse(me, a);
  const rows = await querySubmissions(eq(submissions.assignmentId, assignmentId), { showPlagiarism: true });
  return NextResponse.json({ submissions: rows });
});

// POST /api/submissions  (multipart/form-data: assignmentId, file, note?)
export const POST = handle(async (req: Request) => {
  const me = await requireUser("STUDENT");

  const form = await req.formData();
  const assignmentId = String(form.get("assignmentId") ?? "");
  const note = String(form.get("note") ?? "").trim().slice(0, 1000) || null;
  const file = form.get("file");

  if (!assignmentId) throw new ApiError(400, "assignmentId je obavezan");
  if (!(file instanceof File)) throw new ApiError(400, "Fajl je obavezan");

  const [a] = await db.select().from(assignments).where(eq(assignments.id, assignmentId));
  if (!a) throw new ApiError(404, "Zadatak nije pronadjen");
  if (!(await isEnrolled(me.id, a.courseId))) throw new ApiError(403, "Niste upisani na ovaj predmet");
  if (a.deadline.getTime() < Date.now()) throw new ApiError(403, "Rok za predaju je istekao");

  const ext = validateFile(file);
  const buffer = Buffer.from(await file.arrayBuffer());
  const text = await extractText(buffer, ext);
  const storedName = await saveFile(buffer, ext);

  let created;
  try {
    [created] = await db
      .insert(submissions)
      .values({
        assignmentId, studentId: me.id, fileName: file.name.slice(0, 255), storedName,
        mimeType: mimeFor(ext), fileSize: file.size, extractedText: text, note,
      })
      .returning({ id: submissions.id });
  } catch (e) {
    await removeFiles([storedName]);
    if (pgCode(e) === "23505") throw new ApiError(409, "Vec ste predali rad za ovaj zadatak");
    throw e;
  }

  // Automatska provera plagijarizma (greska provere ne ponistava predaju)
  try {
    await runPlagiarismCheck(created.id);
  } catch (e) {
    console.error("Provera plagijarizma nije uspela", e);
  }

  return NextResponse.json({ id: created.id }, { status: 201 });
});
