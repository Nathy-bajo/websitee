import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth";
import { getSubscribers } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const jar = await cookies();
  if (!verifyToken(jar.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  const subs = await getSubscribers();
  return NextResponse.json({ subscribers: subs });
}
