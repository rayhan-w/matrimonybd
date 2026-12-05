import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  ensureDbReady,
  getSiteSettings,
  isAdminUser,
  mapCountryRow,
  mapPackageRow,
  mapPartnerRow,
  mapProfileRow,
} from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();

  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const totalUsers = Number(
    (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'user'").get() as { cnt: number })
      .cnt
  );
  const totalProfiles = Number(
    (db.prepare("SELECT COUNT(*) as cnt FROM profiles").get() as { cnt: number }).cnt
  );
  const totalBrides = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE gender = 'Bride'").get() as {
        cnt: number;
      }
    ).cnt
  );
  const totalGrooms = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE gender = 'Groom'").get() as {
        cnt: number;
      }
    ).cnt
  );
  const nidVerifiedCount = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE nid_verified = 1").get() as {
        cnt: number;
      }
    ).cnt
  );
  const faceVerifiedCount = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE face_verified = 1").get() as {
        cnt: number;
      }
    ).cnt
  );
  const phoneVerifiedCount = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE phone_verified = 1").get() as {
        cnt: number;
      }
    ).cnt
  );
  const featuredCount = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE is_featured = 1").get() as {
        cnt: number;
      }
    ).cnt
  );
  const suspendedCount = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM profiles WHERE is_suspended = 1").get() as {
        cnt: number;
      }
    ).cnt
  );
  const totalInterests = Number(
    (db.prepare("SELECT COUNT(*) as cnt FROM interests").get() as { cnt: number }).cnt
  );
  const acceptedInterests = Number(
    (
      db.prepare("SELECT COUNT(*) as cnt FROM interests WHERE status = 'accepted'").get() as {
        cnt: number;
      }
    ).cnt
  );
  const totalMessages = Number(
    (db.prepare("SELECT COUNT(*) as cnt FROM messages").get() as { cnt: number }).cnt
  );
  const trxStats = db
    .prepare(
      "SELECT COUNT(*) as cnt, COALESCE(SUM(amount_bdt), 0) as revenue FROM transactions"
    )
    .get() as { cnt: number; revenue: number };

  const profileRows = db
    .prepare(
      `SELECT p.*, u.email, u.phone, u.interests_remaining, u.contacts_remaining,
              u.active_package_id, pkg.name_en as package_name_en,
              v.nid_number, v.nid_image_url, v.nid_status, v.selfie_submitted,
              v.phone_verify_requested, v.phone_to_verify, v.review_note, v.submitted_at,
              pt.name as assigned_partner_name, pt.partner_type as assigned_partner_type,
              pt.partner_code as assigned_partner_code, pt.country as assigned_partner_country
       FROM profiles p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN packages pkg ON pkg.id = u.active_package_id
       LEFT JOIN verifications v ON v.user_id = p.user_id
       LEFT JOIN partners pt ON pt.id = p.assigned_partner_id
       ORDER BY p.id DESC`
    )
    .all();

  const profiles = profileRows.map((row) => ({
    ...mapProfileRow(row),
    email: String(row.email),
    phone: String(row.phone),
    interests_remaining: Number(row.interests_remaining),
    contacts_remaining: Number(row.contacts_remaining),
    package_name_en: row.package_name_en ? String(row.package_name_en) : null,
    nid_number: row.nid_number ? String(row.nid_number) : null,
    nid_image_url: row.nid_image_url ? String(row.nid_image_url) : null,
    nid_status: row.nid_status ? String(row.nid_status) : "none",
    phone_verify_requested: Boolean(row.phone_verify_requested),
    phone_to_verify: row.phone_to_verify ? String(row.phone_to_verify) : null,
    review_note: row.review_note ? String(row.review_note) : null,
    submitted_at: row.submitted_at ? String(row.submitted_at) : null,
    selfie_submitted: Boolean(row.selfie_submitted),
    assigned_partner_name: row.assigned_partner_name ? String(row.assigned_partner_name) : null,
    assigned_partner_type: row.assigned_partner_type ? String(row.assigned_partner_type) : null,
    assigned_partner_code: row.assigned_partner_code ? String(row.assigned_partner_code) : null,
    assigned_partner_country: row.assigned_partner_country
      ? String(row.assigned_partner_country)
      : null,
  }));

  const packageRows = db
    .prepare("SELECT * FROM packages ORDER BY duration_days ASC")
    .all();

  const countryRows = db
    .prepare("SELECT * FROM countries ORDER BY sort_order ASC, name_en ASC")
    .all();

  const partnerRows = db
    .prepare(
      `SELECT pt.*, COUNT(p.id) as assigned_count,
              EXISTS(SELECT 1 FROM users u WHERE u.partner_id = pt.id OR (pt.email != '' AND LOWER(u.email) = LOWER(pt.email))) as has_login
       FROM partners pt
       LEFT JOIN profiles p ON p.assigned_partner_id = pt.id
       GROUP BY pt.id
       ORDER BY pt.id DESC`
    )
    .all();

  const userRows = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.role, u.partner_id, u.interests_remaining, u.contacts_remaining, u.created_at,
              p.id as profile_id, p.biodata_code, p.full_name,
              pt.name as partner_name, pt.partner_code
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN partners pt ON pt.id = u.partner_id
       ORDER BY u.id DESC`
    )
    .all();

  const users = userRows.map((u) => ({
    id: Number(u.id),
    email: String(u.email),
    phone: String(u.phone),
    role: String(u.role),
    partner_id: u.partner_id ? Number(u.partner_id) : null,
    partner_name: u.partner_name ? String(u.partner_name) : null,
    partner_code: u.partner_code ? String(u.partner_code) : null,
    profile_id: u.profile_id ? Number(u.profile_id) : null,
    biodata_code: u.biodata_code ? String(u.biodata_code) : null,
    full_name: u.full_name ? String(u.full_name) : null,
    interests_remaining: Number(u.interests_remaining),
    contacts_remaining: Number(u.contacts_remaining),
    created_at: String(u.created_at),
  }));

  const trxRows = db
    .prepare(
      `SELECT t.id, t.trx_id, t.payment_method, t.amount_bdt, t.status, t.created_at,
              u.email, u.phone, pkg.name_en as package_name
       FROM transactions t
       JOIN users u ON u.id = t.user_id
       JOIN packages pkg ON pkg.id = t.package_id
       ORDER BY t.id DESC
       LIMIT 50`
    )
    .all();

  const transactions = trxRows.map((r) => ({
    id: Number(r.id),
    trx_id: String(r.trx_id),
    payment_method: String(r.payment_method),
    amount_bdt: Number(r.amount_bdt),
    status: String(r.status),
    created_at: String(r.created_at),
    email: String(r.email),
    phone: String(r.phone),
    package_name: String(r.package_name),
  }));

  return NextResponse.json({
    stats: {
      totalUsers,
      totalProfiles,
      totalBrides,
      totalGrooms,
      nidVerifiedCount,
      phoneVerifiedCount,
      faceVerifiedCount,
      featuredCount,
      suspendedCount,
      totalInterests,
      acceptedInterests,
      totalMessages,
      totalTransactions: Number(trxStats.cnt),
      totalRevenueBdt: Number(trxStats.revenue),
    },
    profiles,
    users,
    packages: packageRows.map(mapPackageRow),
    countries: countryRows.map(mapCountryRow),
    partners: partnerRows.map(mapPartnerRow),
    settings: getSiteSettings(db),
    transactions,
  });
}
