import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getContent, saveContent } from "@/lib/store";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth";
import { DEFAULT_CONTENT, type SiteContent } from "@/lib/content";

export const dynamic = "force-dynamic";

// Public: anyone can read the site content.
export async function GET() {
  const content = await getContent();
  return NextResponse.json(content, {
    headers: { "Cache-Control": "no-store" },
  });
}

// Admin only: replace the site content.
export async function PUT(req: Request) {
  const jar = await cookies();
  if (!verifyToken(jar.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  let body: Partial<SiteContent>;
  try {
    body = (await req.json()) as Partial<SiteContent>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  // Merge over defaults so a partial save can never corrupt the shape.
  const content: SiteContent = { ...DEFAULT_CONTENT, ...body };
  await saveContent(content);
  return NextResponse.json({ ok: true });
}
