export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { enrollments, users } from "@/db/schema";
import { ApiError, handle, pgCode } from "@/lib/http";
import { assertManageCourse, loadCourse, requireUser } from "@/lib/guard";

type Ctx = { params: Promise<{ id: string }> };

// Lista upisanih studenata (profesor predmeta / admin)
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  assertManageCourse(me, await loadCourse(id));

  const rows = await db
    .select({
      id: users.id, name: users.name, email: users.email,
      indexNumber: users.indexNumber, enrolledAt: enrollments.createdAt,
    })
    .from(enrollments)
    .innerJoin(users, eq(users.id, enrollments.studentId))
    .where(eq(enrollments.courseId, id))
    .orderBy(users.name);
  return NextResponse.json({ students: rows });
});

const bodySchema = z.object({ email: z.string().trim().toLowerCase().email().optional() });

// POST: profesor predmeta / admin upisuje studenta po e-mail adresi (student se ne upisuje sam)
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  assertManageCourse(me, await loadCourse(id));

  const raw = await req.json().catch(() => ({}));
  const { email } = bodySchema.parse(raw);
  if (!email) throw new ApiError(400, "Unesite e-mail studenta");
  const [student] = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.email, email));
  if (!student || student.role !== "STUDENT") throw new ApiError(404, "Student sa tim e-mailom ne postoji");
  const studentId = student.id;

  try {
    await db.insert(enrollments).values({ courseId: id, studentId });
  } catch (e) {
    if (pgCode(e) === "23505") throw new ApiError(409, "Student je vec upisan na predmet");
    throw e;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
});
