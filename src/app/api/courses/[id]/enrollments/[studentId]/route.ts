export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { enrollments } from "@/db/schema";
import { ApiError, handle } from "@/lib/http";
import { assertManageCourse, loadCourse, requireUser } from "@/lib/guard";

type Ctx = { params: Promise<{ id: string; studentId: string }> };

// Ispis studenta sa predmeta: profesor predmeta / admin
export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id, studentId } = await params;
  assertManageCourse(me, await loadCourse(id));

  const [row] = await db
    .delete(enrollments)
    .where(and(eq(enrollments.courseId, id), eq(enrollments.studentId, studentId)))
    .returning({ id: enrollments.id });
  if (!row) throw new ApiError(404, "Upis nije pronadjen");
  return NextResponse.json({ ok: true });
});
