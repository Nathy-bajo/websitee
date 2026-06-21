import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const jar = await cookies();
  const authed = verifyToken(jar.get(SESSION_COOKIE)?.value);
  return NextResponse.json({ authed });
}
