import { connection, NextResponse } from "next/server";
import { ensureDbReady, findMatchingPartner } from "@/lib/db";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const country = url.searchParams.get("country") || "Bangladesh";
  const division = url.searchParams.get("division") || "";
  const district = url.searchParams.get("district") || "";
  const thana = url.searchParams.get("thana") || "";

  const db = await ensureDbReady();
  const partner = findMatchingPartner(db, { country, division, district, thana });
  return NextResponse.json({ partner });
}
