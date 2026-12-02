import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { enrichProfileForViewer, ensureDbReady, mapProfileRow, persistDb } from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDbReady();
  const myProfile = db
    .prepare("SELECT id FROM profiles WHERE user_id = ?")
    .get(userId) as { id: number } | undefined;

  const sentRows = db
    .prepare(
      `SELECT i.*, p.id as pid, p.user_id as p_user_id, p.biodata_code, p.full_name, p.gender,
              p.managed_by, p.date_of_birth, p.age, p.marital_status, p.height, p.religion,
              p.sect_caste, p.mother_tongue, p.division, p.district, p.current_city, p.hometown,
              p.education_level, p.education_detail, p.profession, p.company_org, p.monthly_income,
              p.family_type, p.father_occupation, p.mother_occupation, p.siblings,
              p.about_me, p.partner_expectations, p.partner_age_min, p.partner_age_max,
              p.partner_districts, p.avatar_variant, p.photo_url, p.photo_privacy,
              p.phone_verified, p.nid_verified, p.face_verified, p.is_featured, p.last_active_at,
              p.created_at as p_created_at
       FROM interests i
       JOIN profiles p ON p.id = i.receiver_profile_id
       WHERE i.sender_user_id = ?
       ORDER BY i.created_at DESC`
    )
    .all(userId);

  const sent = sentRows.map((row) => ({
    id: Number(row.id),
    sender_user_id: Number(row.sender_user_id),
    receiver_profile_id: Number(row.receiver_profile_id),
    status: String(row.status),
    note: String(row.note),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    profile: enrichProfileForViewer(
      db,
      mapProfileRow({
        ...row,
        id: row.pid,
        user_id: row.p_user_id,
        created_at: row.p_created_at,
      }),
      userId
    ),
  }));

  const receivedRows = myProfile
    ? db
        .prepare(
          `SELECT i.*, p.id as pid, p.user_id as p_user_id, p.biodata_code, p.full_name, p.gender,
                  p.managed_by, p.date_of_birth, p.age, p.marital_status, p.height, p.religion,
                  p.sect_caste, p.mother_tongue, p.division, p.district, p.current_city, p.hometown,
                  p.education_level, p.education_detail, p.profession, p.company_org, p.monthly_income,
                  p.family_type, p.father_occupation, p.mother_occupation, p.siblings,
                  p.about_me, p.partner_expectations, p.partner_age_min, p.partner_age_max,
                  p.partner_districts, p.avatar_variant, p.photo_url, p.photo_privacy,
                  p.phone_verified, p.nid_verified, p.face_verified, p.is_featured, p.last_active_at,
                  p.created_at as p_created_at
           FROM interests i
           JOIN profiles p ON p.user_id = i.sender_user_id
           WHERE i.receiver_profile_id = ?
           ORDER BY i.created_at DESC`
        )
        .all(myProfile.id)
    : [];

  const received = receivedRows.map((row) => ({
    id: Number(row.id),
    sender_user_id: Number(row.sender_user_id),
    receiver_profile_id: Number(row.receiver_profile_id),
    status: String(row.status),
    note: String(row.note),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    profile: enrichProfileForViewer(
      db,
      mapProfileRow({
        ...row,
        id: row.pid,
        user_id: row.p_user_id,
        created_at: row.p_created_at,
      }),
      userId
    ),
  }));

  return NextResponse.json({ sent, received });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Please sign in to send an interest" }, { status: 401 });
  }

  const { profileId, note } = (await request.json()) as {
    profileId?: number;
    note?: string;
  };
  if (!profileId) {
    return NextResponse.json({ error: "profileId is required" }, { status: 400 });
  }

  const db = await ensureDbReady();
  const target = db
    .prepare("SELECT id, user_id FROM profiles WHERE id = ?")
    .get(profileId) as { id: number; user_id: number } | undefined;

  if (!target) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }
  if (target.user_id === userId) {
    return NextResponse.json({ error: "Cannot send interest to your own profile" }, { status: 400 });
  }

  const already = db
    .prepare("SELECT id, status FROM interests WHERE sender_user_id = ? AND receiver_profile_id = ?")
    .get(userId, profileId);

  if (already) {
    return NextResponse.json({ error: "Interest already sent to this profile" }, { status: 409 });
  }

  const user = db
    .prepare("SELECT interests_remaining FROM users WHERE id = ?")
    .get(userId) as { interests_remaining: number };

  if (Number(user.interests_remaining) <= 0) {
    return NextResponse.json(
      { error: "NO_CREDITS", message: "No interest credits left. Please upgrade a package." },
      { status: 402 }
    );
  }

  db.prepare(
    "UPDATE users SET interests_remaining = interests_remaining - 1 WHERE id = ?"
  ).run(userId);

  db.prepare(
    "INSERT INTO interests (sender_user_id, receiver_profile_id, status, note) VALUES (?, ?, 'pending', ?)"
  ).run(userId, profileId, (note || "").trim());

  await persistDb();
  return NextResponse.json({
    status: "pending",
    interests_remaining: Number(user.interests_remaining) - 1,
  });
}

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { interestId, status } = (await request.json()) as {
    interestId?: number;
    status?: "accepted" | "declined";
  };

  if (!interestId || (status !== "accepted" && status !== "declined")) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = await ensureDbReady();
  const myProfile = db
    .prepare("SELECT id FROM profiles WHERE user_id = ?")
    .get(userId) as { id: number } | undefined;

  if (!myProfile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const res = db
    .prepare(
      `UPDATE interests SET status = ?, updated_at = datetime('now')
       WHERE id = ? AND receiver_profile_id = ?`
    )
    .run(status, interestId, myProfile.id);

  if (Number(res.changes) === 0) {
    return NextResponse.json({ error: "Interest not found" }, { status: 404 });
  }

  await persistDb();
  return NextResponse.json({ ok: true, status });
}
