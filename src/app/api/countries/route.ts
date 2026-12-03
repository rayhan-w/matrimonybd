import { connection, NextResponse } from "next/server";
import { ensureDbReady, mapCountryRow } from "@/lib/db";

export async function GET() {
  await connection();
  const db = await ensureDbReady();
  const rows = db
    .prepare("SELECT * FROM countries WHERE is_active = 1 ORDER BY sort_order ASC, name_en ASC")
    .all();
  return NextResponse.json({ countries: rows.map(mapCountryRow) });
}
