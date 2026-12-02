import { NextResponse } from "next/server";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { ensureDbReady, getPublicUserById, mapProfileRow, persistDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      password?: string;
    };

    const identifier = (body.identifier || "").trim().toLowerCase();
    const password = body.password || "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email/phone and password are required." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const userRow = db
      .prepare(
        "SELECT id, password_hash FROM users WHERE LOWER(email) = ? OR phone = ?"
      )
      .get(identifier, identifier) as { id: number; password_hash: string } | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return NextResponse.json(
        { error: "Invalid email/phone or password." },
        { status: 401 }
      );
    }

    await setSessionCookie(userRow.id);

    const user = getPublicUserById(db, userRow.id);
    const profileRow = db
      .prepare("SELECT * FROM profiles WHERE user_id = ?")
      .get(userRow.id);

    db.prepare("UPDATE profiles SET last_active_at = datetime('now') WHERE user_id = ?").run(
      userRow.id
    );
    await persistDb();

    return NextResponse.json({
      user,
      profile: profileRow ? mapProfileRow(profileRow) : null,
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
