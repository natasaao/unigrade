export const runtime = "nodejs";

import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, handle, readJson } from "@/lib/http";
import { getCurrentUser } from "@/lib/guard";
import { DEFAULT_PASSWORD } from "@/lib/defaults";

const schema = z.object({
  currentPassword: z.string().min(1, "Unesite trenutnu lozinku"),
  newPassword: z.string().min(8, "Nova lozinka mora imati bar 8 karaktera").max(100),
});

// Promena lozinke (obavezna pri prvoj prijavi). Ne koristi requireUser jer mora raditi i dok je lozinka genericka.
export const PUT = handle(async (req: Request) => {
  const me = await getCurrentUser();
  if (!me) throw new ApiError(401, "Niste prijavljeni");
  const { currentPassword, newPassword } = schema.parse(await readJson(req));

  const [row] = await db.select({ passHash: users.passHash }).from(users).where(eq(users.id, me.id));
  if (!row || !(await bcrypt.compare(currentPassword, row.passHash))) {
    throw new ApiError(400, "Trenutna lozinka nije ispravna");
  }
  if (newPassword === currentPassword || newPassword === DEFAULT_PASSWORD) {
    throw new ApiError(400, "Nova lozinka mora biti drugacija od trenutne i od genericke lozinke");
  }

  await db
    .update(users)
    .set({ passHash: await bcrypt.hash(newPassword, 10), mustChangePassword: false })
    .where(eq(users.id, me.id));
  return NextResponse.json({ ok: true });
});
