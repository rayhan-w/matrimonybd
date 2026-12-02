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
      `SELECT p.* FROM contact_unlocks c
       JOIN profiles p ON p.id = c.profile_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC`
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
  const target = db
    .prepare("SELECT p.id, p.user_id, u.phone, u.email FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.id = ?")
    .get(profileId) as { id: number; user_id: number; phone: string; email: string } | undefined;

  if (!target) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const existing = db
    .prepare("SELECT id FROM contact_unlocks WHERE user_id = ? AND profile_id = ?")
    .get(userId, profileId);

  if (existing) {
    return NextResponse.json({
      unlocked: true,
      contact_phone: target.phone,
      contact_email: target.email,
    });
  }

  const user = db
    .prepare("SELECT contacts_remaining FROM users WHERE id = ?")
    .get(userId) as { contacts_remaining: number };

  if (Number(user.contacts_remaining) <= 0) {
    return NextResponse.json(
      { error: "NO_CREDITS", message: "No contact credits remaining. Please choose a package." },
      { status: 402 }
    );
  }

  db.prepare(
    "UPDATE users SET contacts_remaining = contacts_remaining - 1 WHERE id = ?"
  ).run(userId);

  db.prepare("INSERT INTO contact_unlocks (user_id, profile_id) VALUES (?, ?)").run(
    userId,
    profileId
  );

  await persistDb();
  return NextResponse.json({
    unlocked: true,
    contact_phone: target.phone,
    contact_email: target.email,
    contacts_remaining: Number(user.contacts_remaining) - 1,
  });
}
