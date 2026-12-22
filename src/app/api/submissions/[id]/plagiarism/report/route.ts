export const runtime = "nodejs";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { plagiarismReports, submissions } from "@/db/schema";
import { ApiError, handle } from "@/lib/http";
import { requireUser } from "@/lib/guard";
import { querySubmissions, toReportDto } from "@/lib/queries";
import { renderReportHtml } from "@/lib/reportHtml";
import { loadSubmissionAccess } from "@/lib/submissionAccess";

type Ctx = { params: Promise<{ id: string }> };

// Generisanje i preuzimanje izvestaja o plagijarizmu kao HTML dokumenta
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser("ADMIN", "PROFESOR");
  const { id } = await params;
  const access = await loadSubmissionAccess(id, me);
  if (!access.isManager) throw new ApiError(403, "Nemate pristup izvestaju");

  const [report] = await db.select().from(plagiarismReports).where(eq(plagiarismReports.submissionId, id));
  if (!report) throw new ApiError(404, "Provera jos nije izvrsena");
  const [sub] = await querySubmissions(eq(submissions.id, id), { showPlagiarism: true });

  const html = renderReportHtml(sub, toReportDto(report));
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="izvestaj-plagijarizam-${id}.html"`,
    },
  });
});
