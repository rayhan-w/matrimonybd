import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, getPartnerForUserId, persistDb } from "@/lib/db";

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();

  const partner = getPartnerForUserId(db, userId);
  if (!partner) {
    return NextResponse.json({ error: "Partner access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    profileId?: number;
    phone_verified?: boolean;
    nid_verified?: boolean;
    nid_status?: "pending" | "approved" | "rejected";
    review_note?: string;
  };

  if (!body.profileId) {
    return NextResponse.json({ error: "profileId is required" }, { status: 400 });
  }

  const target = db
    .prepare("SELECT id, user_id, assigned_partner_id FROM profiles WHERE id = ?")
    .get(body.profileId) as
    | { id: number; user_id: number; assigned_partner_id: number | null }
    | undefined;

  if (!target || target.assigned_partner_id !== partner.id) {
    return NextResponse.json(
      { error: "Customer not found under your partner territory" },
      { status: 404 }
    );
  }

  if (typeof body.phone_verified === "boolean") {
    db.prepare("UPDATE profiles SET phone_verified = ? WHERE id = ?").run(
      body.phone_verified ? 1 : 0,
      target.id
    );
  }
  if (typeof body.nid_verified === "boolean") {
    db.prepare("UPDATE profiles SET nid_verified = ? WHERE id = ?").run(
      body.nid_verified ? 1 : 0,
      target.id
    );
  }

  if (
    typeof body.phone_verified === "boolean" ||
    typeof body.nid_verified === "boolean" ||
    body.nid_status !== undefined ||
    body.review_note !== undefined
  ) {
    const nextNidStatus =
      body.nid_status ||
      (typeof body.nid_verified === "boolean"
        ? body.nid_verified
          ? "approved"
          : "rejected"
        : null);

    db.prepare(
      `INSERT INTO verifications (user_id, nid_status, review_note, phone_otp_verified)
       VALUES (?, COALESCE(?, 'none'), ?, COALESCE(?, 0))
       ON CONFLICT(user_id) DO UPDATE SET
         nid_status = COALESCE(?, nid_status),
         review_note = COALESCE(?, review_note),
         phone_otp_verified = COALESCE(?, phone_otp_verified)`
    ).run(
      target.user_id,
      nextNidStatus,
      body.review_note ?? null,
      typeof body.phone_verified === "boolean" ? (body.phone_verified ? 1 : 0) : null,
      nextNidStatus,
      body.review_note ?? null,
      typeof body.phone_verified === "boolean" ? (body.phone_verified ? 1 : 0) : null
    );
  }

  await persistDb();
  return NextResponse.json({ ok: true });
}
