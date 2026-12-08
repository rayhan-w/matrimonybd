import { NextResponse } from "next/server";
import { getSessionUserId, hashPassword } from "@/lib/auth";
import {
  ensureDbReady,
  isAdminUser,
  mapPartnerRow,
  persistDb,
  syncAllProfilePartnerAssignments,
} from "@/lib/db";
import type { PartnerType } from "@/lib/types";

const VALID_TYPES: PartnerType[] = [
  "Channel Partner",
  "Divisional Partner",
  "Branch Partner",
];

export async function GET() {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const rows = db
    .prepare(
      `SELECT pt.*, COUNT(p.id) as assigned_count,
              EXISTS(SELECT 1 FROM users u WHERE u.partner_id = pt.id OR (pt.email != '' AND LOWER(u.email) = LOWER(pt.email))) as has_login
       FROM partners pt
       LEFT JOIN profiles p ON p.assigned_partner_id = pt.id
       GROUP BY pt.id
       ORDER BY pt.id DESC`
    )
    .all();

  return NextResponse.json({ partners: rows.map(mapPartnerRow) });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    name?: string;
    partner_type?: PartnerType;
    phone?: string;
    email?: string;
    country?: string;
    division?: string;
    district?: string;
    thana?: string;
    login_password?: string;
  };

  const name = (body.name || "").trim();
  const phone = (body.phone || "").trim();
  const partnerType = VALID_TYPES.includes(body.partner_type as PartnerType)
    ? (body.partner_type as PartnerType)
    : "Branch Partner";

  if (!name || !phone) {
    return NextResponse.json(
      { error: "Partner name and phone number are required" },
      { status: 400 }
    );
  }

  const prefix =
    partnerType === "Channel Partner"
      ? "CP"
      : partnerType === "Divisional Partner"
        ? "DP"
        : "BP";
  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM partners").get() as { cnt: number };
  const partnerCode = `${prefix}-${100 + Number(countRow.cnt) + 1}`;

  const res = db
    .prepare(
      `INSERT INTO partners
         (partner_code, name, partner_type, phone, email, country, division, district, thana, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      partnerCode,
      name,
      partnerType,
      phone,
      (body.email || "").trim(),
      (body.country || "Bangladesh").trim(),
      (body.division || "").trim(),
      (body.district || "").trim(),
      (body.thana || "").trim()
    );

  const partnerId = Number(res.lastInsertRowid);
  const cleanEmail = (body.email || "").trim().toLowerCase();
  const rawPassword = (body.login_password || "").trim();

  if (cleanEmail) {
    const existingUser = db
      .prepare("SELECT id FROM users WHERE LOWER(email) = ?")
      .get(cleanEmail) as { id: number } | undefined;
    const pwd = rawPassword.length >= 6 ? rawPassword : "partner1234";
    if (!existingUser) {
      const phoneTaken = db.prepare("SELECT id FROM users WHERE phone = ?").get(phone);
      const loginPhone = phoneTaken ? `${phone}-P${partnerId}` : phone;
      db.prepare(
        `INSERT INTO users (email, phone, password_hash, role, partner_id, interests_remaining, contacts_remaining)
         VALUES (?, ?, ?, 'partner', ?, 0, 0)`
      ).run(cleanEmail, loginPhone, hashPassword(pwd), partnerId);
    }
  }

  syncAllProfilePartnerAssignments(db);
  await persistDb();
  const created = db
    .prepare(
      `SELECT *, 0 as assigned_count,
              EXISTS(SELECT 1 FROM users u WHERE u.partner_id = partners.id) as has_login
       FROM partners WHERE id = ?`
    )
    .get(partnerId);

  return NextResponse.json(
    { ok: true, partner: created ? mapPartnerRow(created) : null },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    id?: number;
    is_active?: boolean;
    name?: string;
    phone?: string;
    email?: string;
    country?: string;
    division?: string;
    district?: string;
    thana?: string;
    login_password?: string;
  };

  if (!body.id) {
    return NextResponse.json({ error: "Partner id is required" }, { status: 400 });
  }

  db.prepare(
    `UPDATE partners
     SET is_active = COALESCE(?, is_active),
         name = COALESCE(?, name),
         phone = COALESCE(?, phone),
         email = COALESCE(?, email),
         country = COALESCE(?, country),
         division = COALESCE(?, division),
         district = COALESCE(?, district),
         thana = COALESCE(?, thana)
     WHERE id = ?`
  ).run(
    typeof body.is_active === "boolean" ? (body.is_active ? 1 : 0) : null,
    body.name !== undefined ? body.name.trim() : null,
    body.phone !== undefined ? body.phone.trim() : null,
    body.email !== undefined ? body.email.trim() : null,
    body.country !== undefined ? body.country.trim() : null,
    body.division !== undefined ? body.division.trim() : null,
    body.district !== undefined ? body.district.trim() : null,
    body.thana !== undefined ? body.thana.trim() : null,
    body.id
  );

  if (body.login_password && body.login_password.trim().length >= 6) {
    const pt = db
      .prepare("SELECT id, email, phone FROM partners WHERE id = ?")
      .get(body.id) as { id: number; email: string; phone: string } | undefined;
    if (pt) {
      const loginRow = db
        .prepare("SELECT id FROM users WHERE partner_id = ? OR (email != '' AND LOWER(email) = LOWER(?))")
        .get(pt.id, pt.email) as { id: number } | undefined;
      const newHash = hashPassword(body.login_password.trim());
      if (loginRow) {
        db.prepare("UPDATE users SET password_hash = ?, role = 'partner', partner_id = ? WHERE id = ?").run(
          newHash,
          pt.id,
          loginRow.id
        );
      } else if (pt.email) {
        const phoneTaken = db.prepare("SELECT id FROM users WHERE phone = ?").get(pt.phone);
        const loginPhone = phoneTaken ? `${pt.phone}-P${pt.id}` : pt.phone;
        db.prepare(
          `INSERT INTO users (email, phone, password_hash, role, partner_id, interests_remaining, contacts_remaining)
           VALUES (?, ?, ?, 'partner', ?, 0, 0)`
        ).run(pt.email.toLowerCase(), loginPhone, newHash, pt.id);
      }
    }
  }

  syncAllProfilePartnerAssignments(db);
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
  const id = Number(url.searchParams.get("id") || "0");
  if (!id) {
    return NextResponse.json({ error: "Partner id is required" }, { status: 400 });
  }

  db.prepare("UPDATE profiles SET assigned_partner_id = NULL WHERE assigned_partner_id = ?").run(id);
  db.prepare("DELETE FROM users WHERE role = 'partner' AND partner_id = ?").run(id);
  db.prepare("DELETE FROM partners WHERE id = ?").run(id);
  syncAllProfilePartnerAssignments(db);
  await persistDb();
  return NextResponse.json({ ok: true });
}
