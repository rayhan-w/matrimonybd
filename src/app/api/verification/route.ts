import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, mapProfileRow, persistDb } from "@/lib/db";

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { type, nidNumber } = (await request.json()) as {
    type?: "phone" | "nid" | "face";
    nidNumber?: string;
  };

  const db = await ensureDbReady();

  if (type === "nid") {
    const cleanNid = (nidNumber || "").replace(/\D/g, "");
    if (cleanNid.length < 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10, 13, or 17 digit Bangladesh NID number." },
        { status: 400 }
      );
    }
    db.prepare(
      `INSERT INTO verifications (user_id, nid_number) VALUES (?, ?)
       ON CONFLICT(user_id) DO UPDATE SET nid_number = excluded.nid_number, submitted_at = datetime('now')`
    ).run(userId, cleanNid);
    db.prepare("UPDATE profiles SET nid_verified = 1 WHERE user_id = ?").run(userId);
  } else if (type === "face") {
    db.prepare(
      `INSERT INTO verifications (user_id, selfie_submitted) VALUES (?, 1)
       ON CONFLICT(user_id) DO UPDATE SET selfie_submitted = 1, submitted_at = datetime('now')`
    ).run(userId);
    db.prepare("UPDATE profiles SET face_verified = 1 WHERE user_id = ?").run(userId);
  } else if (type === "phone") {
    db.prepare("UPDATE profiles SET phone_verified = 1 WHERE user_id = ?").run(userId);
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
