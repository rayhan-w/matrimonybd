import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, isAdminUser, persistDb } from "@/lib/db";
import type { SQLInputValue } from "node:sqlite";

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();

  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    profileId?: number;
    nid_verified?: boolean;
    face_verified?: boolean;
    phone_verified?: boolean;
    nid_number?: string;
    nid_status?: "pending" | "approved" | "rejected";
    review_note?: string;
    is_featured?: boolean;
    is_suspended?: boolean;
    interests_remaining?: number;
    contacts_remaining?: number;
    assigned_partner_id?: number | null;
  };

  if (!body.profileId) {
    return NextResponse.json({ error: "profileId is required" }, { status: 400 });
  }

  const target = db
    .prepare("SELECT id, user_id FROM profiles WHERE id = ?")
    .get(body.profileId) as { id: number; user_id: number } | undefined;

  if (!target) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const profileUpdates: string[] = [];
  const profileVals: SQLInputValue[] = [];

  for (const field of [
    "nid_verified",
    "face_verified",
    "phone_verified",
    "is_featured",
    "is_suspended",
  ] as const) {
    if (typeof body[field] === "boolean") {
      profileUpdates.push(`${field} = ?`);
      profileVals.push(body[field] ? 1 : 0);
    }
  }

  if (body.assigned_partner_id !== undefined) {
    profileUpdates.push("assigned_partner_id = ?");
    profileVals.push(body.assigned_partner_id ? Number(body.assigned_partner_id) : null);
  }

  if (profileUpdates.length > 0) {
    profileVals.push(target.id);
    db.prepare(`UPDATE profiles SET ${profileUpdates.join(", ")} WHERE id = ?`).run(
      ...profileVals
    );
  }

  const userUpdates: string[] = [];
  const userVals: SQLInputValue[] = [];

  if (typeof body.interests_remaining === "number" && !Number.isNaN(body.interests_remaining)) {
    userUpdates.push("interests_remaining = ?");
    userVals.push(Math.max(0, Math.floor(body.interests_remaining)));
  }
  if (typeof body.contacts_remaining === "number" && !Number.isNaN(body.contacts_remaining)) {
    userUpdates.push("contacts_remaining = ?");
    userVals.push(Math.max(0, Math.floor(body.contacts_remaining)));
  }

  if (userUpdates.length > 0) {
    userVals.push(target.user_id);
    db.prepare(`UPDATE users SET ${userUpdates.join(", ")} WHERE id = ?`).run(...userVals);
  }

  if (
    typeof body.nid_verified === "boolean" ||
    body.nid_number !== undefined ||
    body.nid_status !== undefined ||
    body.review_note !== undefined ||
    typeof body.phone_verified === "boolean"
  ) {
    const cleanNidNum =
      body.nid_number !== undefined ? body.nid_number.replace(/\D/g, "") || null : null;
    const nextNidStatus =
      body.nid_status ||
      (typeof body.nid_verified === "boolean"
        ? body.nid_verified
          ? "approved"
          : "rejected"
        : null);
    db.prepare(
      `INSERT INTO verifications (user_id, nid_number, nid_status, review_note, phone_otp_verified)
       VALUES (?, ?, COALESCE(?, 'none'), ?, COALESCE(?, 0))
       ON CONFLICT(user_id) DO UPDATE SET
         nid_number = COALESCE(?, nid_number),
         nid_status = COALESCE(?, nid_status),
         review_note = COALESCE(?, review_note),
         phone_otp_verified = COALESCE(?, phone_otp_verified)`
    ).run(
      target.user_id,
      cleanNidNum,
      nextNidStatus,
      body.review_note ?? null,
      typeof body.phone_verified === "boolean" ? (body.phone_verified ? 1 : 0) : null,
      cleanNidNum,
      nextNidStatus,
      body.review_note ?? null,
      typeof body.phone_verified === "boolean" ? (body.phone_verified ? 1 : 0) : null
    );
  }

  await persistDb();
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();

  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const url = new URL(request.url);
  const profileId = Number(url.searchParams.get("profileId") || "0");
  if (!profileId) {
    return NextResponse.json({ error: "profileId is required" }, { status: 400 });
  }

  const target = db
    .prepare(
      "SELECT p.user_id, u.role FROM profiles p JOIN users u ON u.id = p.user_id WHERE p.id = ?"
    )
    .get(profileId) as { user_id: number; role: string } | undefined;

  if (!target) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }
  if (target.role === "admin") {
    return NextResponse.json({ error: "Cannot delete admin user" }, { status: 400 });
  }

  db.prepare("DELETE FROM users WHERE id = ?").run(target.user_id);
  await persistDb();

  return NextResponse.json({ ok: true });
}
