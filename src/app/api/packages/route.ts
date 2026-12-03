import { connection, NextResponse } from "next/server";
import { ensureDbReady, mapPackageRow } from "@/lib/db";

export async function GET() {
  await connection();
  const db = await ensureDbReady();
  const rows = db.prepare("SELECT * FROM packages ORDER BY duration_days ASC").all();
  return NextResponse.json({ packages: rows.map(mapPackageRow) });
}
