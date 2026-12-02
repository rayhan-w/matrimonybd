import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { enrichProfileForViewer, ensureDbReady, mapProfileRow } from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await ensureDbReady();
    const viewerUserId = await getSessionUserId();

    const row = Number.isNaN(Number(id))
      ? db.prepare("SELECT * FROM profiles WHERE biodata_code = ?").get(id)
      : db.prepare("SELECT * FROM profiles WHERE id = ?").get(Number(id));

    if (!row) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const profile = enrichProfileForViewer(db, mapProfileRow(row), viewerUserId);
    return NextResponse.json({ profile });
  } catch (err) {
    console.error("Profile detail GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
