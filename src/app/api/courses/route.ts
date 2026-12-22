export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { and, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses, users } from "@/db/schema";
import { ApiError, handle, pgCode, readJson } from "@/lib/http";
import { requireUser } from "@/lib/guard";
import { courseSelect, toCourseDto } from "@/lib/courses";

// GET /api/courses?q=...  (student vidi samo predmete na koje je upisan, profesor svoje, admin sve)
export const GET = handle(async (req: NextRequest) => {
  const me = await requireUser();
  const q = req.nextUrl.searchParams.get("q")?.trim();

  const filters = [];
  if (q) filters.push(or(ilike(courses.name, `%${q}%`), ilike(courses.code, `%${q}%`))!);
  if (me.role === "PROFESOR") filters.push(eq(courses.professorId, me.id));
  if (me.role === "STUDENT") {
    filters.push(sql`exists (select 1 from enrollments e where e.course_id = ${courses.id} and e.student_id = ${me.id})`);
  }

  const rows = await courseSelect(me.id).where(and(...filters)).orderBy(courses.name);
  return NextResponse.json({ courses: rows.map(toCourseDto) });
});

const createSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(3, "Naziv mora imati bar 3 karaktera").max(150),
  description: z.string().trim().max(2000).optional(),
  semester: z.string().trim().max(20).optional(),
  professorId: z.string().uuid().optional(),
});

export const POST = handle(async (req: Request) => {
  await requireUser("ADMIN"); // predmete kreira iskljucivo administrator
  const body = createSchema.parse(await readJson(req));

  const professorId = body.professorId;
  if (!professorId) throw new ApiError(400, "Morate izabrati profesora");

  const [prof] = await db.select({ role: users.role }).from(users).where(eq(users.id, professorId));
  if (!prof || prof.role !== "PROFESOR") throw new ApiError(400, "Izabrani korisnik nije profesor");

  try {
    const [created] = await db
      .insert(courses)
      .values({
        code: body.code.toUpperCase(), name: body.name,
        description: body.description || null, semester: body.semester || null, professorId,
      })
      .returning({ id: courses.id });
    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (e) {
    if (pgCode(e) === "23505") throw new ApiError(409, "Predmet sa ovom sifrom vec postoji");
    throw e;
  }
});
