// Storage abstraction.
// In production (Vercel) it uses Vercel Blob. Locally, with no BLOB token,
// it falls back to a JSON file on disk so you can develop without any cloud setup.

import { DEFAULT_CONTENT, type SiteContent } from "./content";

const CONTENT_KEY = "content.json";
const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

function merge(stored: Partial<SiteContent> | null): SiteContent {
  if (!stored) return DEFAULT_CONTENT;
  return { ...DEFAULT_CONTENT, ...stored };
}

// ---------- Vercel Blob backend ----------
async function readBlob(): Promise<SiteContent> {
  const { list } = await import("@vercel/blob");
  const { blobs } = await list({ prefix: CONTENT_KEY, limit: 1 });
  if (!blobs.length) return DEFAULT_CONTENT;
  const res = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) return DEFAULT_CONTENT;
  return merge((await res.json()) as Partial<SiteContent>);
}

async function writeBlob(content: SiteContent): Promise<void> {
  const { put } = await import("@vercel/blob");
  await put(CONTENT_KEY, JSON.stringify(content), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    cacheControlMaxAge: 0,
  });
}

// ---------- Local file backend (dev) ----------
function localPath() {
  // resolved lazily so the modules aren't bundled in edge contexts
  const path = require("path") as typeof import("path");
  return path.join(process.cwd(), "data", "content.local.json");
}

async function readLocal(): Promise<SiteContent> {
  const fs = (await import("fs")).promises;
  try {
    const raw = await fs.readFile(localPath(), "utf8");
    return merge(JSON.parse(raw) as Partial<SiteContent>);
  } catch {
    return DEFAULT_CONTENT;
  }
}

async function writeLocal(content: SiteContent): Promise<void> {
  const fs = (await import("fs")).promises;
  const path = await import("path");
  await fs.mkdir(path.dirname(localPath()), { recursive: true });
  await fs.writeFile(localPath(), JSON.stringify(content, null, 2), "utf8");
}

// ---------- Public API ----------
export async function getContent(): Promise<SiteContent> {
  try {
    return hasBlob() ? await readBlob() : await readLocal();
  } catch (err) {
    console.error("getContent failed, serving defaults:", err);
    return DEFAULT_CONTENT;
  }
}

export async function saveContent(content: SiteContent): Promise<void> {
  if (hasBlob()) await writeBlob(content);
  else await writeLocal(content);
}

// ---------- Newsletter subscribers ----------
const SUBS_KEY = "subscribers.json";
export type Subscriber = { email: string; at: string };

function subsLocalPath() {
  const path = require("path") as typeof import("path");
  return path.join(process.cwd(), "data", "subscribers.local.json");
}

export async function getSubscribers(): Promise<Subscriber[]> {
  try {
    if (hasBlob()) {
      const { list } = await import("@vercel/blob");
      const { blobs } = await list({ prefix: SUBS_KEY, limit: 1 });
      if (!blobs.length) return [];
      const res = await fetch(`${blobs[0].url}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return [];
      return (await res.json()) as Subscriber[];
    }
    const fs = (await import("fs")).promises;
    const raw = await fs.readFile(subsLocalPath(), "utf8");
    return JSON.parse(raw) as Subscriber[];
  } catch {
    return [];
  }
}

async function writeSubscribers(list: Subscriber[]): Promise<void> {
  if (hasBlob()) {
    const { put } = await import("@vercel/blob");
    await put(SUBS_KEY, JSON.stringify(list), {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      cacheControlMaxAge: 0,
    });
    return;
  }
  const fs = (await import("fs")).promises;
  const path = await import("path");
  await fs.mkdir(path.dirname(subsLocalPath()), { recursive: true });
  await fs.writeFile(subsLocalPath(), JSON.stringify(list, null, 2), "utf8");
}

// returns true if newly added, false if it was already on the list
export async function addSubscriber(email: string, at: string): Promise<boolean> {
  const clean = email.trim().toLowerCase();
  const list = await getSubscribers();
  if (list.some((s) => s.email.toLowerCase() === clean)) return false;
  list.push({ email: email.trim(), at });
  await writeSubscribers(list);
  return true;
}

// Upload an image and return its public URL.
export async function saveImage(
  filename: string,
  data: Buffer | ArrayBuffer,
  contentType: string,
): Promise<string> {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `uploads/${Date.now()}-${safe}`;

  if (hasBlob()) {
    const { put } = await import("@vercel/blob");
    const blob = await put(key, buf, { access: "public", contentType });
    return blob.url;
  }

  // local: write into /public/uploads and serve from /uploads/...
  const fs = (await import("fs")).promises;
  const path = await import("path");
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  const file = `${Date.now()}-${safe}`;
  await fs.writeFile(path.join(dir, file), buf);
  return `/uploads/${file}`;
}
