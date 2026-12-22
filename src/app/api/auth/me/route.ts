export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/guard";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}
