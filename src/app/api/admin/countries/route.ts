import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, isAdminUser, mapCountryRow, persistDb } from "@/lib/db";

function parseCommaOrArray(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof input === "string") {
    return input
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export async function GET() {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const rows = db
    .prepare("SELECT * FROM countries ORDER BY sort_order ASC, name_en ASC")
    .all();
  return NextResponse.json({ countries: rows.map(mapCountryRow) });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();
  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    name_en?: string;
    name_bn?: string;
    code?: string;
    dial_code?: string;
    phone_placeholder?: string;
    divisions?: string[] | string;
    districts?: string[] | string;
    sort_order?: number;
  };

  const nameEn = (body.name_en || "").trim();
  const nameBn = (body.name_bn || nameEn).trim();
  const code = (body.code || "").trim().toUpperCase().slice(0, 6);
  const dialCodeRaw = (body.dial_code || "+880").trim();
  const dialCode = dialCodeRaw.startsWith("+") ? dialCodeRaw : `+${dialCodeRaw}`;
  const phonePlaceholder = (body.phone_placeholder || `${dialCode}XXXXXXXXXX`).trim();
  const divisions = parseCommaOrArray(body.divisions);
  const districts = parseCommaOrArray(body.districts);
  const sortOrder = typeof body.sort_order === "number" ? Math.floor(body.sort_order) : 50;

  if (!nameEn) {
    return NextResponse.json({ error: "Country name (English) is required" }, { status: 400 });
  }

  const dup = db
    .prepare("SELECT id FROM countries WHERE LOWER(name_en) = LOWER(?)")
    .get(nameEn);
  if (dup) {
    return NextResponse.json({ error: "Country already exists" }, { status: 409 });
  }

  const res = db
    .prepare(
      `INSERT INTO countries
         (name_en, name_bn, code, dial_code, phone_placeholder, divisions_json, districts_json, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    )
    .run(
      nameEn,
      nameBn,
      code,
      dialCode,
      phonePlaceholder,
      JSON.stringify(divisions),
      JSON.stringify(districts),
      sortOrder
    );

  await persistDb();
  const created = db
    .prepare("SELECT * FROM countries WHERE id = ?")
    .get(Number(res.lastInsertRowid));

  return NextResponse.json(
    { ok: true, country: created ? mapCountryRow(created) : null },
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
    name_en?: string;
    name_bn?: string;
    code?: string;
    dial_code?: string;
    phone_placeholder?: string;
    divisions?: string[] | string;
    districts?: string[] | string;
    is_active?: boolean;
    sort_order?: number;
  };

  if (!body.id) {
    return NextResponse.json({ error: "Country id is required" }, { status: 400 });
  }

  const existing = db.prepare("SELECT id FROM countries WHERE id = ?").get(body.id);
  if (!existing) {
    return NextResponse.json({ error: "Country not found" }, { status: 404 });
  }

  const dialCode =
    body.dial_code !== undefined
      ? body.dial_code.trim().startsWith("+")
        ? body.dial_code.trim()
        : `+${body.dial_code.trim()}`
      : null;

  db.prepare(
    `UPDATE countries
     SET name_en = COALESCE(?, name_en),
         name_bn = COALESCE(?, name_bn),
         code = COALESCE(?, code),
         dial_code = COALESCE(?, dial_code),
         phone_placeholder = COALESCE(?, phone_placeholder),
         divisions_json = COALESCE(?, divisions_json),
         districts_json = COALESCE(?, districts_json),
         is_active = COALESCE(?, is_active),
         sort_order = COALESCE(?, sort_order)
     WHERE id = ?`
  ).run(
    body.name_en ? body.name_en.trim() : null,
    body.name_bn ? body.name_bn.trim() : null,
    body.code !== undefined ? body.code.trim().toUpperCase().slice(0, 6) : null,
    dialCode,
    body.phone_placeholder !== undefined ? body.phone_placeholder.trim() : null,
    body.divisions !== undefined ? JSON.stringify(parseCommaOrArray(body.divisions)) : null,
    body.districts !== undefined ? JSON.stringify(parseCommaOrArray(body.districts)) : null,
    typeof body.is_active === "boolean" ? (body.is_active ? 1 : 0) : null,
    typeof body.sort_order === "number" ? Math.floor(body.sort_order) : null,
    body.id
  );

  await persistDb();
  const updated = db.prepare("SELECT * FROM countries WHERE id = ?").get(body.id);
  return NextResponse.json({ ok: true, country: updated ? mapCountryRow(updated) : null });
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
    return NextResponse.json({ error: "Country id is required" }, { status: 400 });
  }

  db.prepare("DELETE FROM countries WHERE id = ?").run(id);
  await persistDb();
  return NextResponse.json({ ok: true });
}
