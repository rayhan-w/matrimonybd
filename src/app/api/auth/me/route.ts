import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, enrichProfileForViewer, getPublicUserById, mapProfileRow } from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ user: null, profile: null });
  }

  const db = await ensureDbReady();
  const user = getPublicUserById(db, userId);
  if (!user) {
    return NextResponse.json({ user: null, profile: null });
  }

  const profileRow = db
    .prepare("SELECT * FROM profiles WHERE user_id = ?")
    .get(userId);

  const verificationRow = db
    .prepare("SELECT * FROM verifications WHERE user_id = ?")
    .get(userId);

  return NextResponse.json({
    user,
    profile: profileRow
      ? enrichProfileForViewer(db, mapProfileRow(profileRow), userId)
      : null,
    verification: verificationRow ?? null,
  });
}
