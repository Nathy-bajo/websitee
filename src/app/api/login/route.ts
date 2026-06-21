import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { checkPassword, createToken, SESSION_COOKIE, cookieOptions } from "@/lib/auth";

export async function POST(req: Request) {
  let password = "";
  try {
    const body = (await req.json()) as { password?: string };
    password = body.password ?? "";
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { error: "Admin password is not configured on the server." },
      { status: 500 },
    );
  }
  if (!checkPassword(password || "")) {
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }
  const jar = await cookies();
  jar.set(SESSION_COOKIE, createToken(), cookieOptions);
  return NextResponse.json({ ok: true });
}
