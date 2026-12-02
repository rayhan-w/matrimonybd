import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { enrichProfileForViewer, ensureDbReady, mapProfileRow, persistDb } from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDbReady();
  const rows = db
    .prepare(
      `SELECT p.* FROM shortlists s
       JOIN profiles p ON p.id = s.profile_id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC`
    )
    .all(userId);

  const profiles = rows.map((r) =>
    enrichProfileForViewer(db, mapProfileRow(r), userId)
  );

  return NextResponse.json({ profiles });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Please sign in first" }, { status: 401 });
  }

  const { profileId } = (await request.json()) as { profileId?: number };
  if (!profileId) {
    return NextResponse.json({ error: "profileId is required" }, { status: 400 });
  }

  const db = await ensureDbReady();
  const existing = db
    .prepare("SELECT id FROM shortlists WHERE user_id = ? AND profile_id = ?")
    .get(userId, profileId);

  if (existing) {
    db.prepare("DELETE FROM shortlists WHERE user_id = ? AND profile_id = ?").run(
      userId,
      profileId
    );
    await persistDb();
    return NextResponse.json({ shortlisted: false });
  } else {
    db.prepare("INSERT INTO shortlists (user_id, profile_id) VALUES (?, ?)").run(
      userId,
      profileId
    );
    await persistDb();
    return NextResponse.json({ shortlisted: true });
  }
}
