import { NextResponse } from "next/server";
import { getDb, mapPackageRow } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM packages ORDER BY duration_days ASC").all();
  return NextResponse.json({ packages: rows.map(mapPackageRow) });
}
