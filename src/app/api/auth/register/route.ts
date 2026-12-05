import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import {
  ensureDbReady,
  findMatchingPartner,
  getPublicUserById,
  mapProfileRow,
  persistDb,
} from "@/lib/db";

function computeAge(dob: string): number {
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 25;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(18, Math.min(75, age));
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const fullName = String(body.full_name || "").trim();
    const gender = body.gender === "Bride" ? "Bride" : "Groom";

    if (!email || !phone || password.length < 6 || !fullName) {
      return NextResponse.json(
        { error: "Name, email, phone, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const existing = db
      .prepare("SELECT id FROM users WHERE LOWER(email) = ? OR phone = ?")
      .get(email, phone);

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or phone number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    // Give new signups 2 complimentary starter interests so they can try immediately
    const userRes = db
      .prepare(
        `INSERT INTO users (email, phone, password_hash, role, interests_remaining, contacts_remaining)
         VALUES (?, ?, ?, 'user', 2, 1)`
      )
      .run(email, phone, passwordHash);

    const userId = Number(userRes.lastInsertRowid);
    const biodataCode = `MBD-${1000 + userId}`;
    const dob = String(body.date_of_birth || "1998-01-01");
    const age = computeAge(dob);

    const avatarVariant =
      gender === "Bride"
        ? `bride-${((userId - 1) % 4) + 1}`
        : `groom-${((userId - 1) % 4) + 1}`;

    const countryVal = String(body.country || "Bangladesh");
    const divisionVal = String(body.division || "Dhaka");
    const districtVal = String(body.district || "Dhaka");
    const thanaVal = String(body.thana || "");
    const matchedPartner = findMatchingPartner(db, {
      country: countryVal,
      division: divisionVal,
      district: districtVal,
      thana: thanaVal,
    });

    db.prepare(
      `INSERT INTO profiles (
        user_id, biodata_code, full_name, gender, managed_by, date_of_birth, age,
        marital_status, height, religion, sect_caste, mother_tongue,
        country, division, district, thana, current_city, hometown,
        education_level, education_detail, profession, company_org, monthly_income,
        family_type, father_occupation, mother_occupation, siblings,
        about_me, partner_expectations, partner_age_min, partner_age_max, partner_districts,
        avatar_variant, photo_url, photo_privacy, phone_verified, nid_verified, face_verified, is_featured,
        assigned_partner_id
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, 0, 0, 0, 0,
        ?
      )`
    ).run(
      userId,
      biodataCode,
      fullName,
      gender,
      String(body.managed_by || "Self"),
      dob,
      age,
      String(body.marital_status || "Never Married"),
      String(body.height || "5' 6\""),
      String(body.religion || "Islam"),
      String(body.sect_caste || ""),
      String(body.mother_tongue || "Bengali"),
      countryVal,
      divisionVal,
      districtVal,
      thanaVal,
      String(body.current_city || districtVal),
      String(body.hometown || districtVal),
      String(body.education_level || "Bachelor's / Honors"),
      String(body.education_detail || "Graduate"),
      String(body.profession || "Private Service"),
      String(body.company_org || ""),
      String(body.monthly_income || "Negotiable"),
      String(body.family_type || "Nuclear Family"),
      String(body.father_occupation || "Retired / Service"),
      String(body.mother_occupation || "Homemaker"),
      String(body.siblings || "1 sibling"),
      String(
        body.about_me ||
          "Warm, respectful, and family-oriented individual looking for a compatible life partner."
      ),
      String(
        body.partner_expectations ||
          "Seeking an educated, kind-hearted partner with strong family values."
      ),
      Number(body.partner_age_min || 21),
      Number(body.partner_age_max || 32),
      String(body.partner_districts || "Any"),
      avatarVariant,
      body.photo_url ? String(body.photo_url) : null,
      body.photo_privacy === "protected" ? "protected" : "public",
      matchedPartner ? matchedPartner.id : null
    );

    const nidNum = String(body.nid_number || "").replace(/\D/g, "");
    const nidImg = body.nid_image_url ? String(body.nid_image_url).trim() : null;
    const hasNidSubmission = Boolean(nidNum || nidImg);
    db.prepare(
      `INSERT INTO verifications (
         user_id, nid_number, nid_image_url, nid_status,
         phone_otp_verified, phone_verify_requested, phone_to_verify, submitted_at
       ) VALUES (?, ?, ?, ?, 0, 1, ?, datetime('now'))`
    ).run(
      userId,
      nidNum || null,
      nidImg || null,
      hasNidSubmission ? "pending" : "none",
      phone
    );

    await persistDb();
    await setSessionCookie(userId);

    const user = getPublicUserById(db, userId);
    const profileRow = db
      .prepare("SELECT * FROM profiles WHERE user_id = ?")
      .get(userId);

    return NextResponse.json(
      { user, profile: profileRow ? mapProfileRow(profileRow) : null },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
