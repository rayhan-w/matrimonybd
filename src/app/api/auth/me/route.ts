import { NextResponse } from "next/server";
import { getImpersonatorAdminId, getSessionUserId } from "@/lib/auth";
import {
  ensureDbReady,
  enrichProfileForViewer,
  getPublicUserById,
  isAdminUser,
  mapProfileRow,
} from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ user: null, profile: null, impersonatingAdmin: null });
  }

  const db = await ensureDbReady();
  const user = getPublicUserById(db, userId);
  if (!user) {
    return NextResponse.json({ user: null, profile: null, impersonatingAdmin: null });
  }

  const profileRow = db
    .prepare("SELECT * FROM profiles WHERE user_id = ?")
    .get(userId);

  const verificationRow = db
    .prepare("SELECT * FROM verifications WHERE user_id = ?")
    .get(userId);

  const impersonatorId = await getImpersonatorAdminId();
  let impersonatingAdmin: { id: number; email: string } | null = null;
  if (impersonatorId && impersonatorId !== userId && isAdminUser(db, impersonatorId)) {
    const adminRow = getPublicUserById(db, impersonatorId);
    if (adminRow) {
      impersonatingAdmin = { id: adminRow.id, email: adminRow.email };
    }
  }

  return NextResponse.json({
    user,
    profile: profileRow
      ? enrichProfileForViewer(db, mapProfileRow(profileRow), userId)
      : null,
    verification: verificationRow ?? null,
    impersonatingAdmin,
  });
}
