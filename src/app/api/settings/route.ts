import { connection, NextResponse } from "next/server";
import { ensureDbReady, getSiteSettings } from "@/lib/db";

export async function GET() {
  await connection();
  const db = await ensureDbReady();
  const settings = getSiteSettings(db);
  return NextResponse.json({ settings });
}
