export const runtime = "nodejs";

import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AUTH_COOKIE, cookieOpts, signAuthToken } from "@/lib/auth";
import { ApiError, handle, readJson } from "@/lib/http";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Neispravan e-mail"),
  password: z.string().min(1, "Unesite lozinku"),
});

export const POST = handle(async (req: Request) => {
  const { email, password } = schema.parse(await readJson(req));

  const [u] = await db.select().from(users).where(eq(users.email, email));
  // Ista poruka za nepostojeci nalog i pogresnu lozinku (ne otkrivamo koji e-mailovi postoje)
  if (!u || !(await bcrypt.compare(password, u.passHash))) {
    throw new ApiError(401, "Pogresan e-mail ili lozinka");
  }

  const token = signAuthToken({ sub: u.id, email: u.email, role: u.role });
  const res = NextResponse.json({
    user: { id: u.id, name: u.name, email: u.email, role: u.role, indexNumber: u.indexNumber,
      mustChangePassword: u.mustChangePassword, createdAt: u.createdAt },
  });
  res.cookies.set(AUTH_COOKIE, token, cookieOpts());
  return res;
});
