import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  ensureDbReady,
  getSiteSettings,
  isAdminUser,
  persistDb,
  resetSiteSettings,
  saveSiteSettings,
} from "@/lib/db";
import type { SiteSettings } from "@/lib/site-settings";

export async function GET() {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  return NextResponse.json({ settings: getSiteSettings(db) });
}

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as Partial<SiteSettings>;
  const settings = saveSiteSettings(db, body);
  await persistDb();

  return NextResponse.json({ ok: true, settings });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as { action?: string };
  if (body.action === "reset") {
    const settings = resetSiteSettings(db);
    await persistDb();
    return NextResponse.json({ ok: true, settings });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
