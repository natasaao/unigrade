export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { ApiError, handle } from "@/lib/http";
import { requireUser } from "@/lib/guard";
import { loadSubmissionAccess } from "@/lib/submissionAccess";
import { querySubmissions } from "@/lib/queries";
import { removeFiles } from "@/lib/upload";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const { id } = await params;
  const access = await loadSubmissionAccess(id, me);
  const [row] = await querySubmissions(eq(submissions.id, id), { showPlagiarism: access.isManager });
  return NextResponse.json({ submission: row });
});

// Student moze da povuce rad dok nije ocenjen; profesor/admin uvek
export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const { id } = await params;
  const access = await loadSubmissionAccess(id, me);
  if (access.isOwner && !access.isManager && access.status === "GRADED") {
    throw new ApiError(403, "Ocenjen rad ne moze da se povuce");
  }
  await db.delete(submissions).where(eq(submissions.id, id));
  await removeFiles([access.storedName]);
  return NextResponse.json({ ok: true });
});
