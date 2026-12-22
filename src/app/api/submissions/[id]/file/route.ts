export const runtime = "nodejs";

import { requireUser } from "@/lib/guard";
import { handle } from "@/lib/http";
import { readStoredFile } from "@/lib/upload";
import { loadSubmissionAccess } from "@/lib/submissionAccess";

type Ctx = { params: Promise<{ id: string }> };

// Preuzimanje originalnog fajla rada
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const { id } = await params;
  const s = await loadSubmissionAccess(id, me);
  const buffer = await readStoredFile(s.storedName);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": s.mimeType,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(s.fileName)}`,
    },
  });
});
