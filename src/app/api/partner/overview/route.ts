import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  ensureDbReady,
  getPartnerForUserId,
  mapProfileRow,
  persistDb,
  syncAllProfilePartnerAssignments,
} from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();

  const partner = getPartnerForUserId(db, userId);
  if (!partner) {
    return NextResponse.json({ error: "Partner access required" }, { status: 403 });
  }

  const unassigned = db
    .prepare("SELECT COUNT(*) as cnt FROM profiles WHERE assigned_partner_id IS NULL")
    .get() as { cnt: number };
  if (Number(unassigned.cnt) > 0) {
    const changed = syncAllProfilePartnerAssignments(db);
    if (changed > 0) await persistDb();
  }

  const rows = db
    .prepare(
      `SELECT p.*, u.email, u.phone, u.interests_remaining, u.contacts_remaining,
              v.nid_number, v.nid_image_url, v.nid_status,
              v.phone_verify_requested, v.phone_to_verify, v.review_note, v.submitted_at
       FROM profiles p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN verifications v ON v.user_id = p.user_id
       WHERE p.assigned_partner_id = ?
       ORDER BY p.id DESC`
    )
    .all(partner.id);

  const customers = rows.map((row) => ({
    ...mapProfileRow(row),
    email: String(row.email),
    phone: String(row.phone),
    nid_number: row.nid_number ? String(row.nid_number) : null,
    nid_image_url: row.nid_image_url ? String(row.nid_image_url) : null,
    nid_status: row.nid_status ? String(row.nid_status) : "none",
    phone_verify_requested: Boolean(row.phone_verify_requested),
    phone_to_verify: row.phone_to_verify ? String(row.phone_to_verify) : null,
    review_note: row.review_note ? String(row.review_note) : null,
    submitted_at: row.submitted_at ? String(row.submitted_at) : null,
  }));

  const stats = {
    totalAssigned: customers.length,
    phoneVerifiedCount: customers.filter((c) => c.phone_verified).length,
    nidVerifiedCount: customers.filter((c) => c.nid_verified).length,
    pendingPhoneCount: customers.filter((c) => !c.phone_verified).length,
    pendingNidCount: customers.filter((c) => !c.nid_verified && c.nid_status === "pending").length,
  };

  return NextResponse.json({ partner, stats, customers });
}
