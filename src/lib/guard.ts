import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments, users } from "@/db/schema";
import { AUTH_COOKIE, verifyAuthToken } from "@/lib/auth";
import { ApiError } from "@/lib/http";
import type { Role } from "@/shared/types";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  indexNumber: string | null;
  mustChangePassword: boolean;
  createdAt: Date;
};

// Cita JWT iz cookie-ja i ucitava korisnika iz baze (rola se uvek uzima iz baze)
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    const claims = verifyAuthToken(token);
    const [u] = await db
      .select({
        id: users.id, name: users.name, email: users.email,
        role: users.role, indexNumber: users.indexNumber,
        mustChangePassword: users.mustChangePassword, createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, claims.sub));
    return u ?? null;
  } catch {
    return null;
  }
}

// Zahteva prijavljenog korisnika, opciono sa jednom od dozvoljenih rola
export async function requireUser(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Niste prijavljeni");
  // Dok korisnik ne promeni genericku lozinku, sve zasticene rute su blokirane
  if (user.mustChangePassword) throw new ApiError(403, "Morate promeniti lozinku pre nastavka rada");
  if (roles.length > 0 && !roles.includes(user.role)) {
    throw new ApiError(403, "Nemate dozvolu za ovu operaciju");
  }
  return user;
}

export async function loadCourse(courseId: string) {
  const [course] = await db.select().from(courses).where(eq(courses.id, courseId));
  if (!course) throw new ApiError(404, "Predmet nije pronadjen");
  return course;
}

export function canManageCourse(user: CurrentUser, course: { professorId: string }) {
  return user.role === "ADMIN" || (user.role === "PROFESOR" && course.professorId === user.id);
}

export function assertManageCourse(user: CurrentUser, course: { professorId: string }) {
  if (!canManageCourse(user, course)) {
    throw new ApiError(403, "Nemate pravo upravljanja ovim predmetom");
  }
}

export async function isEnrolled(studentId: string, courseId: string) {
  const [row] = await db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.studentId, studentId), eq(enrollments.courseId, courseId)));
  return !!row;
}

// Pregled predmeta: upravljac ili upisan student
export async function assertReadCourse(user: CurrentUser, course: { id: string; professorId: string }) {
  if (canManageCourse(user, course)) return;
  if (user.role === "STUDENT" && (await isEnrolled(user.id, course.id))) return;
  throw new ApiError(403, "Nemate pristup ovom predmetu");
}
