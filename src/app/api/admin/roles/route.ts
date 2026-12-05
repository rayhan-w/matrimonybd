import { NextResponse } from "next/server";
import { getSessionUserId, hashPassword } from "@/lib/auth";
import { ensureDbReady, isAdminUser, persistDb } from "@/lib/db";

const VALID_ROLES = ["user", "partner", "admin"] as const;
type UserRole = (typeof VALID_ROLES)[number];

export async function PATCH(request: Request) {
  const callerId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!callerId || !isAdminUser(db, callerId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    userId?: number;
    role?: UserRole;
    partner_id?: number | null;
  };

  const targetUserId = Number(body.userId || 0);
  if (!targetUserId || !body.role || !VALID_ROLES.includes(body.role)) {
    return NextResponse.json({ error: "Valid userId and role are required" }, { status: 400 });
  }

  if (targetUserId === callerId && body.role !== "admin") {
    return NextResponse.json(
      { error: "You cannot remove Admin role from your own active account." },
      { status: 400 }
    );
  }

  const target = db.prepare("SELECT id FROM users WHERE id = ?").get(targetUserId);
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const nextPartnerId =
    body.role === "partner" ? (body.partner_id ? Number(body.partner_id) : null) : null;

  db.prepare("UPDATE users SET role = ?, partner_id = ? WHERE id = ?").run(
    body.role,
    nextPartnerId,
    targetUserId
  );

  await persistDb();
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const callerId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!callerId || !isAdminUser(db, callerId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    email?: string;
    phone?: string;
    password?: string;
    role?: UserRole;
    partner_id?: number | null;
  };

  const email = (body.email || "").trim().toLowerCase();
  const phone = (body.phone || "").trim();
  const password = (body.password || "").trim();
  const role: UserRole =
    body.role && VALID_ROLES.includes(body.role) ? body.role : "user";

  if (!email || !phone || password.length < 6) {
    return NextResponse.json(
      { error: "Email, phone, and password (min 6 chars) are required." },
      { status: 400 }
    );
  }

  const exists = db
    .prepare("SELECT id FROM users WHERE LOWER(email) = ? OR phone = ?")
    .get(email, phone);
  if (exists) {
    return NextResponse.json(
      { error: "An account with this email or phone already exists." },
      { status: 409 }
    );
  }

  const partnerId = role === "partner" && body.partner_id ? Number(body.partner_id) : null;
  const res = db
    .prepare(
      `INSERT INTO users (email, phone, password_hash, role, partner_id, interests_remaining, contacts_remaining)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      email,
      phone,
      hashPassword(password),
      role,
      partnerId,
      role === "admin" ? 999 : 2,
      role === "admin" ? 999 : 1
    );

  await persistDb();
  return NextResponse.json({ ok: true, id: Number(res.lastInsertRowid) }, { status: 201 });
}

export async function DELETE(request: Request) {
  const callerId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!callerId || !isAdminUser(db, callerId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const url = new URL(request.url);
  const targetUserId = Number(url.searchParams.get("userId") || "0");
  if (!targetUserId || targetUserId === callerId) {
    return NextResponse.json({ error: "Cannot delete this account." }, { status: 400 });
  }

  const target = db
    .prepare("SELECT role FROM users WHERE id = ?")
    .get(targetUserId) as { role: string } | undefined;
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (target.role === "admin") {
    const adminCnt = Number(
      (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'").get() as { cnt: number })
        .cnt
    );
    if (adminCnt <= 1) {
      return NextResponse.json(
        { error: "Cannot delete the last remaining Admin account." },
        { status: 400 }
      );
    }
  }

  db.prepare("DELETE FROM users WHERE id = ?").run(targetUserId);
  await persistDb();
  return NextResponse.json({ ok: true });
}
