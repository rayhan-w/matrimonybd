import { NextResponse } from "next/server";
import {
  clearImpersonatorCookie,
  getImpersonatorAdminId,
  getSessionUserId,
  setImpersonatorCookie,
  setSessionCookie,
} from "@/lib/auth";
import { ensureDbReady, isAdminUser } from "@/lib/db";

export async function POST(request: Request) {
  const callerId = await getSessionUserId();
  const db = await ensureDbReady();

  // Allow either direct admin OR an already-impersonating admin switching to another target
  const existingImpersonator = await getImpersonatorAdminId();
  const adminId = isAdminUser(db, callerId)
    ? callerId
    : isAdminUser(db, existingImpersonator)
      ? existingImpersonator
      : null;

  if (!adminId) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    userId?: number;
    profileId?: number;
    partnerId?: number;
  };

  let targetUser:
    | { id: number; email: string; role: string }
    | undefined;

  if (body.userId) {
    targetUser = db
      .prepare("SELECT id, email, role FROM users WHERE id = ?")
      .get(Number(body.userId)) as typeof targetUser;
  } else if (body.profileId) {
    targetUser = db
      .prepare(
        `SELECT u.id, u.email, u.role
         FROM profiles p
         JOIN users u ON u.id = p.user_id
         WHERE p.id = ?`
      )
      .get(Number(body.profileId)) as typeof targetUser;
  } else if (body.partnerId) {
    const pt = db
      .prepare("SELECT id, email FROM partners WHERE id = ?")
      .get(Number(body.partnerId)) as { id: number; email: string } | undefined;
    if (pt) {
      targetUser = db
        .prepare(
          "SELECT id, email, role FROM users WHERE partner_id = ? OR (email != '' AND LOWER(email) = LOWER(?)) LIMIT 1"
        )
        .get(pt.id, pt.email) as typeof targetUser;
    }
  }

  if (!targetUser) {
    return NextResponse.json({ error: "Target user account not found" }, { status: 404 });
  }

  await setImpersonatorCookie(adminId);
  await setSessionCookie(targetUser.id);

  const redirectTo =
    targetUser.role === "partner"
      ? "/partner"
      : targetUser.role === "admin"
        ? "/admin"
        : "/dashboard";

  return NextResponse.json({
    ok: true,
    redirectTo,
    targetUser,
  });
}

export async function DELETE() {
  const adminId = await getImpersonatorAdminId();
  const db = await ensureDbReady();

  if (!adminId || !isAdminUser(db, adminId)) {
    await clearImpersonatorCookie();
    return NextResponse.json({ error: "No active Admin impersonation session" }, { status: 403 });
  }

  await setSessionCookie(adminId);
  await clearImpersonatorCookie();

  return NextResponse.json({
    ok: true,
    redirectTo: "/admin",
  });
}
