import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, isAdminUser, mapPackageRow, persistDb } from "@/lib/db";

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  const db = await ensureDbReady();

  if (!userId || !isAdminUser(db, userId)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await request.json()) as {
    id?: number;
    price_bdt?: number;
    duration_days?: number;
    interests_quota?: number;
    contacts_quota?: number;
    is_popular?: boolean;
  };

  if (!body.id) {
    return NextResponse.json({ error: "Package id is required" }, { status: 400 });
  }

  const existing = db.prepare("SELECT * FROM packages WHERE id = ?").get(body.id);
  if (!existing) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }

  if (body.is_popular === true) {
    db.prepare("UPDATE packages SET is_popular = 0").run();
  }

  db.prepare(
    `UPDATE packages
     SET price_bdt = COALESCE(?, price_bdt),
         duration_days = COALESCE(?, duration_days),
         interests_quota = COALESCE(?, interests_quota),
         contacts_quota = COALESCE(?, contacts_quota),
         is_popular = COALESCE(?, is_popular)
     WHERE id = ?`
  ).run(
    typeof body.price_bdt === "number" ? Math.max(0, Math.floor(body.price_bdt)) : null,
    typeof body.duration_days === "number" ? Math.max(1, Math.floor(body.duration_days)) : null,
    typeof body.interests_quota === "number"
      ? Math.max(0, Math.floor(body.interests_quota))
      : null,
    typeof body.contacts_quota === "number" ? Math.max(0, Math.floor(body.contacts_quota)) : null,
    typeof body.is_popular === "boolean" ? (body.is_popular ? 1 : 0) : null,
    body.id
  );

  await persistDb();
  const updated = db.prepare("SELECT * FROM packages WHERE id = ?").get(body.id);
  return NextResponse.json({
    ok: true,
    package: updated ? mapPackageRow(updated) : null,
  });
}
