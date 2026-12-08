import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  enrichProfileForViewer,
  ensureDbReady,
  findMatchingPartner,
  mapProfileRow,
  persistDb,
} from "@/lib/db";
import type { SQLInputValue } from "node:sqlite";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const sp = url.searchParams;

    const gender = sp.get("gender") || "";
    const religion = sp.get("religion") || "";
    const country = sp.get("country") || "";
    const division = sp.get("division") || "";
    const district = sp.get("district") || "";
    const maritalStatus = sp.get("maritalStatus") || "";
    const education = sp.get("education") || "";
    const query = (sp.get("q") || "").trim();
    const ageMin = Number(sp.get("ageMin") || "0");
    const ageMax = Number(sp.get("ageMax") || "0");
    const verifiedOnly = sp.get("verifiedOnly") === "true";
    const nidOnly = sp.get("nidOnly") === "true";
    const faceOnly = sp.get("faceOnly") === "true";
    const featuredOnly = sp.get("featured") === "true";
    const sort = sp.get("sort") || "active";

    const clauses: string[] = ["is_suspended = 0"];
    const params: SQLInputValue[] = [];

    if (gender && gender !== "Any") {
      clauses.push("gender = ?");
      params.push(gender);
    }
    if (religion && religion !== "Any") {
      clauses.push("religion = ?");
      params.push(religion);
    }
    if (country && country !== "Any") {
      clauses.push("country = ?");
      params.push(country);
    }
    if (division && division !== "Any") {
      clauses.push("division = ?");
      params.push(division);
    }
    if (district && district !== "Any") {
      clauses.push("(district = ? OR hometown = ? OR current_city LIKE ?)");
      params.push(district, district, `%${district}%`);
    }
    if (maritalStatus && maritalStatus !== "Any") {
      clauses.push("marital_status = ?");
      params.push(maritalStatus);
    }
    if (education && education !== "Any") {
      clauses.push("education_level = ?");
      params.push(education);
    }
    if (ageMin > 0) {
      clauses.push("age >= ?");
      params.push(ageMin);
    }
    if (ageMax > 0) {
      clauses.push("age <= ?");
      params.push(ageMax);
    }
    if (verifiedOnly) {
      clauses.push("(nid_verified = 1 AND phone_verified = 1)");
    }
    if (nidOnly) {
      clauses.push("nid_verified = 1");
    }
    if (faceOnly) {
      clauses.push("face_verified = 1");
    }
    if (featuredOnly) {
      clauses.push("is_featured = 1");
    }
    if (query) {
      clauses.push(
        "(full_name LIKE ? OR profession LIKE ? OR education_detail LIKE ? OR district LIKE ? OR biodata_code LIKE ?)"
      );
      const like = `%${query}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

    let orderSql = "ORDER BY is_featured DESC, last_active_at DESC";
    if (sort === "newest") {
      orderSql = "ORDER BY created_at DESC, id DESC";
    } else if (sort === "age_asc") {
      orderSql = "ORDER BY age ASC";
    }

    const db = await ensureDbReady();
    const viewerUserId = await getSessionUserId();
    const rows = db
      .prepare(`SELECT * FROM profiles ${whereSql} ${orderSql}`)
      .all(...params);

    const profiles = rows.map((r) =>
      enrichProfileForViewer(db, mapProfileRow(r), viewerUserId)
    );

    return NextResponse.json({ profiles, total: profiles.length });
  } catch (err) {
    console.error("Profiles GET error:", err);
    return NextResponse.json({ error: "Failed to load profiles" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const db = await ensureDbReady();

    const existing = db
      .prepare("SELECT * FROM profiles WHERE user_id = ?")
      .get(userId);
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const allowedFields = [
      "full_name",
      "managed_by",
      "date_of_birth",
      "marital_status",
      "height",
      "religion",
      "sect_caste",
      "mother_tongue",
      "country",
      "division",
      "district",
      "thana",
      "current_city",
      "hometown",
      "education_level",
      "education_detail",
      "profession",
      "company_org",
      "monthly_income",
      "family_type",
      "father_occupation",
      "mother_occupation",
      "siblings",
      "about_me",
      "partner_expectations",
      "partner_age_min",
      "partner_age_max",
      "partner_districts",
      "photo_url",
      "photo_privacy",
    ] as const;

    const updates: string[] = [];
    const values: SQLInputValue[] = [];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates.push(`${field} = ?`);
        if (field === "partner_age_min" || field === "partner_age_max") {
          values.push(Number(body[field]));
        } else if (field === "photo_url") {
          values.push(body[field] ? String(body[field]) : null);
        } else {
          values.push(String(body[field]));
        }
      }
    }

    if (typeof body.date_of_birth === "string" && body.date_of_birth.trim()) {
      const birth = new Date(body.date_of_birth.trim());
      if (!Number.isNaN(birth.getTime())) {
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        const m = now.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
          age--;
        }
        updates.push("age = ?");
        values.push(Math.max(18, Math.min(75, age)));
      }
    }

    if (updates.length > 0) {
      if (
        body.country !== undefined ||
        body.division !== undefined ||
        body.district !== undefined ||
        body.thana !== undefined
      ) {
        const existingRec = existing as Record<string, unknown>;
        const matchedPartner = findMatchingPartner(db, {
          country: String(body.country ?? existingRec.country ?? "Bangladesh"),
          division: String(body.division ?? existingRec.division ?? ""),
          district: String(body.district ?? existingRec.district ?? ""),
          thana: String(body.thana ?? existingRec.thana ?? ""),
        });
        updates.push("assigned_partner_id = ?");
        values.push(matchedPartner ? matchedPartner.id : null);
      }
      updates.push("last_active_at = datetime('now')");
      values.push(userId);
      db.prepare(`UPDATE profiles SET ${updates.join(", ")} WHERE user_id = ?`).run(
        ...values
      );
      await persistDb();
    }

    const updated = db.prepare("SELECT * FROM profiles WHERE user_id = ?").get(userId);
    return NextResponse.json({
      profile: updated ? enrichProfileForViewer(db, mapProfileRow(updated), userId) : null,
    });
  } catch (err) {
    console.error("Profiles PATCH error:", err);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
