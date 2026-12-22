export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { plagiarismReports } from "@/db/schema";
import { ApiError, handle } from "@/lib/http";
import { requireUser } from "@/lib/guard";
import { toReportDto } from "@/lib/queries";
import { runPlagiarismCheck } from "@/lib/plagiarism";
import { loadSubmissionAccess } from "@/lib/submissionAccess";

type Ctx = { params: Promise<{ id: string }> };

// Izvestaj o plagijarizmu vide samo profesor predmeta i administrator
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  const access = await loadSubmissionAccess(id, me);
  if (!access.isManager) throw new ApiError(403, "Nemate pristup izvestaju");

  const [report] = await db.select().from(plagiarismReports).where(eq(plagiarismReports.submissionId, id));
  if (!report) throw new ApiError(404, "Provera jos nije izvrsena");
  return NextResponse.json({ report: toReportDto(report) });
});

// Ponovno pokretanje provere
export const POST = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  const access = await loadSubmissionAccess(id, me);
  if (!access.isManager) throw new ApiError(403, "Nemate pristup");

  const report = await runPlagiarismCheck(id);
  return NextResponse.json({ report: toReportDto(report) }, { status: 201 });
});
