import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { ensureDbReady, getPublicUserById, mapPackageRow, persistDb } from "@/lib/db";

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Please sign in to purchase a package" }, { status: 401 });
  }

  const { packageId, paymentMethod } = (await request.json()) as {
    packageId?: number;
    paymentMethod?: "bKash" | "Nagad" | "Card";
  };

  if (!packageId) {
    return NextResponse.json({ error: "packageId is required" }, { status: 400 });
  }

  const db = await ensureDbReady();
  const pkgRow = db.prepare("SELECT * FROM packages WHERE id = ?").get(packageId);
  if (!pkgRow) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }

  const pkg = mapPackageRow(pkgRow);
  const expiresAt = new Date(
    Date.now() + pkg.duration_days * 24 * 60 * 60 * 1000
  ).toISOString();

  db.prepare(
    `UPDATE users
     SET active_package_id = ?,
         package_expires_at = ?,
         interests_remaining = interests_remaining + ?,
         contacts_remaining = contacts_remaining + ?
     WHERE id = ?`
  ).run(pkg.id, expiresAt, pkg.interests_quota, pkg.contacts_quota, userId);

  const trxId = `MBD${randomBytes(4).toString("hex").toUpperCase()}`;
  db.prepare(
    `INSERT INTO transactions (user_id, package_id, payment_method, trx_id, amount_bdt, status)
     VALUES (?, ?, ?, ?, ?, 'completed')`
  ).run(userId, pkg.id, paymentMethod || "bKash", trxId, pkg.price_bdt);

  await persistDb();
  const user = getPublicUserById(db, userId);
  return NextResponse.json({
    ok: true,
    trxId,
    user,
    package: pkg,
  });
}
