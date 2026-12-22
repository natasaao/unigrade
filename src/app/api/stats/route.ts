export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { handle } from "@/lib/http";
import { requireUser } from "@/lib/guard";
import type { StatCard } from "@/shared/types";

async function one<T>(query: ReturnType<typeof sql>) {
  const res = await db.execute(query);
  return res.rows[0] as T;
}

// Brojaci za pocetnu stranicu, zavisno od role
export const GET = handle(async () => {
  const me = await requireUser();
  let cards: StatCard[] = [];

  if (me.role === "ADMIN") {
    const r = await one<Record<string, number>>(sql`select
      (select count(*)::int from users) as users,
      (select count(*)::int from courses) as courses,
      (select count(*)::int from submissions) as submissions,
      (select count(*)::int from plagiarism_reports where score > 40) as flagged`);
    cards = [
      { label: "Korisnika", value: r.users }, { label: "Predmeta", value: r.courses },
      { label: "Predatih radova", value: r.submissions }, { label: "Radova sa visokim plagijarizmom", value: r.flagged },
    ];
  } else if (me.role === "PROFESOR") {
    const r = await one<Record<string, number>>(sql`select
      (select count(*)::int from courses where professor_id = ${me.id}) as courses,
      (select count(*)::int from assignments a join courses c on c.id = a.course_id where c.professor_id = ${me.id}) as assignments,
      (select count(*)::int from submissions s join assignments a on a.id = s.assignment_id join courses c on c.id = a.course_id
         where c.professor_id = ${me.id} and s.status <> 'GRADED') as pending,
      (select count(*)::int from plagiarism_reports p join submissions s on s.id = p.submission_id
         join assignments a on a.id = s.assignment_id join courses c on c.id = a.course_id
         where c.professor_id = ${me.id} and p.score > 40) as flagged`);
    cards = [
      { label: "Moji predmeti", value: r.courses }, { label: "Zadaci", value: r.assignments },
      { label: "Radovi za ocenjivanje", value: r.pending }, { label: "Sumnjivi radovi (>40%)", value: r.flagged },
    ];
  } else {
    const r = await one<Record<string, number | null>>(sql`select
      (select count(*)::int from enrollments where student_id = ${me.id}) as courses,
      (select count(*)::int from submissions where student_id = ${me.id}) as submitted,
      (select count(*)::int from submissions where student_id = ${me.id} and status = 'GRADED') as graded,
      (select round(avg(g.points * 100.0 / a.max_points), 1) from grades g join submissions s on s.id = g.submission_id
         join assignments a on a.id = s.assignment_id where s.student_id = ${me.id}) as avg_percent`);
    cards = [
      { label: "Upisani predmeti", value: r.courses ?? 0 }, { label: "Predati radovi", value: r.submitted ?? 0 },
      { label: "Ocenjeni radovi", value: r.graded ?? 0 },
      { label: "Prosek (%)", value: r.avg_percent ?? "—" },
    ];
  }
  return NextResponse.json({ cards });
});
