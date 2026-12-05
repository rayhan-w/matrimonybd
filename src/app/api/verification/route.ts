import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, mapProfileRow, persistDb } from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDbReady();
  const row = db
    .prepare(
      `SELECT nid_number, nid_image_url, nid_status, phone_verify_requested, phone_to_verify, review_note, submitted_at
       FROM verifications WHERE user_id = ?`
    )
    .get(userId) as
    | {
        nid_number: string | null;
        nid_image_url: string | null;
        nid_status: string;
        phone_verify_requested: number;
        phone_to_verify: string | null;
        review_note: string | null;
        submitted_at: string;
      }
    | undefined;

  return NextResponse.json({
    verification: row
      ? {
          nid_number: row.nid_number,
          nid_image_url: row.nid_image_url,
          nid_status: row.nid_status || "none",
          phone_verify_requested: Boolean(row.phone_verify_requested),
          phone_to_verify: row.phone_to_verify,
          review_note: row.review_note,
          submitted_at: row.submitted_at,
        }
      : null,
  });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { type, nidNumber, nidImageUrl, phoneNumber } = (await request.json()) as {
    type?: "phone" | "nid";
    nidNumber?: string;
    nidImageUrl?: string;
    phoneNumber?: string;
  };

  const db = await ensureDbReady();

  if (type === "nid") {
    const cleanNid = (nidNumber || "").replace(/\D/g, "");
    const cleanImg = (nidImageUrl || "").trim();
    if (cleanNid.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10, 13, or 17 digit NID number." },
        { status: 400 }
      );
    }
    if (!cleanImg) {
      return NextResponse.json(
        { error: "Please upload a clear picture of your NID card." },
        { status: 400 }
      );
    }

    db.prepare(
      `INSERT INTO verifications (user_id, nid_number, nid_image_url, nid_status, submitted_at)
       VALUES (?, ?, ?, 'pending', datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET
         nid_number = excluded.nid_number,
         nid_image_url = excluded.nid_image_url,
         nid_status = 'pending',
         review_note = NULL,
         submitted_at = datetime('now')`
    ).run(userId, cleanNid, cleanImg);

    // Requires manual Admin/Partner approval after checking the uploaded NID photo
    db.prepare("UPDATE profiles SET nid_verified = 0 WHERE user_id = ?").run(userId);
  } else if (type === "phone") {
    const uRow = db
      .prepare("SELECT phone FROM users WHERE id = ?")
      .get(userId) as { phone: string } | undefined;
    const phoneToVerify = (phoneNumber || uRow?.phone || "").trim();
    if (!phoneToVerify) {
      return NextResponse.json({ error: "Phone number is required" }, { status: 400 });
    }
    db.prepare(
      `INSERT INTO verifications (user_id, phone_verify_requested, phone_to_verify, submitted_at)
       VALUES (?, 1, ?, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET
         phone_verify_requested = 1,
         phone_to_verify = excluded.phone_to_verify,
         submitted_at = datetime('now')`
    ).run(userId, phoneToVerify);
  } else {
    return NextResponse.json({ error: "Invalid verification type" }, { status: 400 });
  }

  await persistDb();
  const updated = db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(userId);
  return NextResponse.json({
    ok: true,
    profile: updated ? mapProfileRow(updated) : null,
  });
}
