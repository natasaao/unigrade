import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assignments, courses, submissions } from "@/db/schema";
import { ApiError } from "@/lib/http";
import { canManageCourse, type CurrentUser } from "@/lib/guard";

// Ucitava rad zajedno sa informacijom o profesoru predmeta i proverava pristup:
// dozvoljeno je vlasniku (studentu) i profesoru predmeta / administratoru.
export async function loadSubmissionAccess(id: string, me: CurrentUser) {
  const [s] = await db
    .select({
      id: submissions.id, studentId: submissions.studentId, storedName: submissions.storedName,
      fileName: submissions.fileName, mimeType: submissions.mimeType, status: submissions.status,
      maxPoints: assignments.maxPoints, professorId: courses.professorId,
    })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .innerJoin(courses, eq(courses.id, assignments.courseId))
    .where(eq(submissions.id, id));
  if (!s) throw new ApiError(404, "Rad nije pronadjen");

  const isOwner = me.role === "STUDENT" && s.studentId === me.id;
  const isManager = canManageCourse(me, s);
  if (!isOwner && !isManager) throw new ApiError(403, "Nemate pristup ovom radu");
  return { ...s, isOwner, isManager };
}
