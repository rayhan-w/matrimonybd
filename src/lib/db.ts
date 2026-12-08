import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { get, put } from "@vercel/blob";
import { hashPassword } from "./auth";
import {
  DEFAULT_SITE_SETTINGS,
  type FaqEntry,
  type SiteSettings,
} from "./site-settings";
import {
  BD_DISTRICTS,
  BD_DIVISIONS,
  type CountryRecord,
  type PackageRecord,
  type PartnerRecord,
  type PartnerType,
  type ProfileRecord,
  type UserPublic,
} from "./types";

const BLOB_DB_PATHNAME = "matrimony-db/matrimony.db";

const globalForDb = globalThis as unknown as {
  __matrimonyDb?: DatabaseSync;
  __matrimonyInitialized?: boolean;
  __lastBlobEtag?: string;
  __blobSyncPromise?: Promise<DatabaseSync>;
};

function getDbFilePath(): string {
  const dataDir = process.env.VERCEL
    ? "/tmp/matrimony-data"
    : path.join(process.cwd(), "data");
  mkdirSync(dataDir, { recursive: true });
  return path.join(dataDir, "matrimony.db");
}

function openSqliteFile(dbPath: string): DatabaseSync {
  const db = new DatabaseSync(dbPath);
  // Use DELETE journal + FULL sync so every write is flushed directly to matrimony.db
  // even if a shared cPanel/LiteSpeed worker is recycled between requests.
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = DELETE;");
  db.exec("PRAGMA synchronous = FULL;");
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}

function createDbConnection(): DatabaseSync {
  return openSqliteFile(getDbFilePath());
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__matrimonyDb) {
    globalForDb.__matrimonyDb = createDbConnection();
  }
  if (!globalForDb.__matrimonyInitialized) {
    initSchemaAndSeed(globalForDb.__matrimonyDb);
    globalForDb.__matrimonyInitialized = true;
  }
  return globalForDb.__matrimonyDb;
}

export async function persistDb(): Promise<void> {
  if (!globalForDb.__matrimonyDb) {
    return;
  }
  try {
    globalForDb.__matrimonyDb.exec("PRAGMA wal_checkpoint(TRUNCATE);");
  } catch {
    // ignore if already in DELETE journal mode
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return;
  }
  try {
    const buf = readFileSync(getDbFilePath());
    const uploaded = await put(BLOB_DB_PATHNAME, buf, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    globalForDb.__lastBlobEtag = uploaded.etag;
  } catch (err) {
    console.error("Failed to persist SQLite DB to Vercel Blob:", err);
  }
}

export async function ensureDbReady(): Promise<DatabaseSync> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return getDb();
  }

  if (globalForDb.__blobSyncPromise) {
    return globalForDb.__blobSyncPromise;
  }

  globalForDb.__blobSyncPromise = (async () => {
    try {
      const dbPath = getDbFilePath();
      const result = await get(BLOB_DB_PATHNAME, {
        access: "private",
        useCache: false,
        ifNoneMatch: globalForDb.__lastBlobEtag,
      });

      if (result?.statusCode === 304 && globalForDb.__matrimonyDb) {
        return globalForDb.__matrimonyDb;
      }

      if (result?.statusCode === 200 && result.stream) {
        const arrayBuf = await new Response(result.stream).arrayBuffer();
        const bytes = Buffer.from(arrayBuf);
        if (bytes.length > 0) {
          if (globalForDb.__matrimonyDb) {
            try {
              globalForDb.__matrimonyDb.close();
            } catch {}
            globalForDb.__matrimonyDb = undefined;
          }
          for (const suffix of ["-wal", "-shm"]) {
            if (existsSync(`${dbPath}${suffix}`)) {
              try {
                rmSync(`${dbPath}${suffix}`);
              } catch {}
            }
          }
          writeFileSync(dbPath, bytes);
          globalForDb.__matrimonyDb = openSqliteFile(dbPath);
          const migrated = initSchemaAndSeed(globalForDb.__matrimonyDb);
          globalForDb.__matrimonyInitialized = true;
          globalForDb.__lastBlobEtag = result.blob.etag;
          if (migrated) {
            await persistDb();
          }
          return globalForDb.__matrimonyDb;
        }
      }

      const localDb = getDb();
      await persistDb();
      return localDb;
    } catch (err) {
      console.error("Vercel Blob DB sync fallback to local /tmp:", err);
      return getDb();
    } finally {
      globalForDb.__blobSyncPromise = undefined;
    }
  })();

  return globalForDb.__blobSyncPromise;
}

function initSchemaAndSeed(db: DatabaseSync): boolean {
  db.exec(`
    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_en TEXT NOT NULL,
      name_bn TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      price_bdt INTEGER NOT NULL,
      interests_quota INTEGER NOT NULL,
      contacts_quota INTEGER NOT NULL,
      badge_en TEXT,
      badge_bn TEXT,
      features_en TEXT NOT NULL,
      features_bn TEXT NOT NULL,
      is_popular INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      partner_id INTEGER,
      active_package_id INTEGER REFERENCES packages(id),
      package_expires_at TEXT,
      interests_remaining INTEGER NOT NULL DEFAULT 0,
      contacts_remaining INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      biodata_code TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      gender TEXT NOT NULL CHECK(gender IN ('Groom', 'Bride')),
      managed_by TEXT NOT NULL DEFAULT 'Self',
      date_of_birth TEXT NOT NULL,
      age INTEGER NOT NULL,
      marital_status TEXT NOT NULL DEFAULT 'Never Married',
      height TEXT NOT NULL,
      religion TEXT NOT NULL,
      sect_caste TEXT NOT NULL DEFAULT '',
      mother_tongue TEXT NOT NULL DEFAULT 'Bengali',
      country TEXT NOT NULL DEFAULT 'Bangladesh',
      division TEXT NOT NULL,
      district TEXT NOT NULL,
      thana TEXT NOT NULL DEFAULT '',
      current_city TEXT NOT NULL,
      hometown TEXT NOT NULL,
      education_level TEXT NOT NULL,
      education_detail TEXT NOT NULL,
      profession TEXT NOT NULL,
      company_org TEXT NOT NULL DEFAULT '',
      monthly_income TEXT NOT NULL DEFAULT '',
      family_type TEXT NOT NULL DEFAULT 'Nuclear Family',
      father_occupation TEXT NOT NULL DEFAULT '',
      mother_occupation TEXT NOT NULL DEFAULT '',
      siblings TEXT NOT NULL DEFAULT '',
      about_me TEXT NOT NULL,
      partner_expectations TEXT NOT NULL,
      partner_age_min INTEGER NOT NULL DEFAULT 21,
      partner_age_max INTEGER NOT NULL DEFAULT 32,
      partner_districts TEXT NOT NULL DEFAULT 'Any',
      avatar_variant TEXT NOT NULL DEFAULT 'rose-1',
      photo_url TEXT,
      photo_privacy TEXT NOT NULL DEFAULT 'public' CHECK(photo_privacy IN ('public', 'protected')),
      phone_verified INTEGER NOT NULL DEFAULT 1,
      nid_verified INTEGER NOT NULL DEFAULT 0,
      face_verified INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_suspended INTEGER NOT NULL DEFAULT 0,
      assigned_partner_id INTEGER,
      last_active_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS interests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'accepted', 'declined')),
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(sender_user_id, receiver_profile_id)
    );

    CREATE TABLE IF NOT EXISTS contact_unlocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, profile_id)
    );

    CREATE TABLE IF NOT EXISTS shortlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      profile_id INTEGER NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, profile_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      read_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      package_id INTEGER NOT NULL REFERENCES packages(id),
      payment_method TEXT NOT NULL,
      trx_id TEXT NOT NULL,
      amount_bdt INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'completed',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      nid_number TEXT,
      nid_image_url TEXT,
      nid_status TEXT NOT NULL DEFAULT 'none',
      selfie_submitted INTEGER NOT NULL DEFAULT 0,
      phone_otp_verified INTEGER NOT NULL DEFAULT 0,
      phone_verify_requested INTEGER NOT NULL DEFAULT 0,
      phone_to_verify TEXT,
      review_note TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS countries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name_en TEXT UNIQUE NOT NULL,
      name_bn TEXT NOT NULL,
      code TEXT NOT NULL DEFAULT '',
      dial_code TEXT NOT NULL DEFAULT '+880',
      phone_placeholder TEXT NOT NULL DEFAULT '+8801XXXXXXXXX',
      divisions_json TEXT NOT NULL DEFAULT '[]',
      districts_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 100,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS partners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      partner_type TEXT NOT NULL CHECK(partner_type IN ('Channel Partner', 'Divisional Partner', 'Branch Partner')),
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT 'Bangladesh',
      division TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL DEFAULT '',
      thana TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const pkgCountRow = db.prepare("SELECT COUNT(*) as cnt FROM packages").get() as { cnt: number };
  if (Number(pkgCountRow.cnt) === 0) {
    seedPackages(db);
  }

  const userCountRow = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (Number(userCountRow.cnt) === 0) {
    seedUsersAndProfiles(db);
  }

  return ensureAdminAndMigrations(db);
}

function ensureAdminAndMigrations(db: DatabaseSync): boolean {
  let changed = false;

  const uCols = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
  if (!uCols.some((c) => c.name === "partner_id")) {
    db.exec("ALTER TABLE users ADD COLUMN partner_id INTEGER;");
    changed = true;
  }

  const vCols = db.prepare("PRAGMA table_info(verifications)").all() as Array<{ name: string }>;
  if (!vCols.some((c) => c.name === "nid_image_url")) {
    db.exec("ALTER TABLE verifications ADD COLUMN nid_image_url TEXT;");
    changed = true;
  }
  if (!vCols.some((c) => c.name === "nid_status")) {
    db.exec("ALTER TABLE verifications ADD COLUMN nid_status TEXT NOT NULL DEFAULT 'none';");
    changed = true;
  }
  if (!vCols.some((c) => c.name === "phone_verify_requested")) {
    db.exec(
      "ALTER TABLE verifications ADD COLUMN phone_verify_requested INTEGER NOT NULL DEFAULT 0;"
    );
    changed = true;
  }
  if (!vCols.some((c) => c.name === "phone_to_verify")) {
    db.exec("ALTER TABLE verifications ADD COLUMN phone_to_verify TEXT;");
    changed = true;
  }
  if (!vCols.some((c) => c.name === "review_note")) {
    db.exec("ALTER TABLE verifications ADD COLUMN review_note TEXT;");
    changed = true;
  }

  const cols = db.prepare("PRAGMA table_info(profiles)").all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === "is_suspended")) {
    db.exec("ALTER TABLE profiles ADD COLUMN is_suspended INTEGER NOT NULL DEFAULT 0;");
    changed = true;
  }
  if (!cols.some((c) => c.name === "country")) {
    db.exec("ALTER TABLE profiles ADD COLUMN country TEXT NOT NULL DEFAULT 'Bangladesh';");
    changed = true;
  }
  if (!cols.some((c) => c.name === "thana")) {
    db.exec("ALTER TABLE profiles ADD COLUMN thana TEXT NOT NULL DEFAULT '';");
    changed = true;
  }
  if (!cols.some((c) => c.name === "assigned_partner_id")) {
    db.exec("ALTER TABLE profiles ADD COLUMN assigned_partner_id INTEGER;");
    changed = true;
  }

  const mCols = db.prepare("PRAGMA table_info(messages)").all() as Array<{ name: string }>;
  if (!mCols.some((c) => c.name === "is_read")) {
    db.exec("ALTER TABLE messages ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0;");
    changed = true;
  }
  if (!mCols.some((c) => c.name === "read_at")) {
    db.exec("ALTER TABLE messages ADD COLUMN read_at TEXT;");
    changed = true;
  }

  const cCols = db.prepare("PRAGMA table_info(countries)").all() as Array<{ name: string }>;
  if (!cCols.some((c) => c.name === "dial_code")) {
    db.exec("ALTER TABLE countries ADD COLUMN dial_code TEXT NOT NULL DEFAULT '+880';");
    changed = true;
  }
  if (!cCols.some((c) => c.name === "phone_placeholder")) {
    db.exec(
      "ALTER TABLE countries ADD COLUMN phone_placeholder TEXT NOT NULL DEFAULT '+8801XXXXXXXXX';"
    );
    changed = true;
  }
  if (!cCols.some((c) => c.name === "divisions_json")) {
    db.exec("ALTER TABLE countries ADD COLUMN divisions_json TEXT NOT NULL DEFAULT '[]';");
    changed = true;
  }
  if (!cCols.some((c) => c.name === "districts_json")) {
    db.exec("ALTER TABLE countries ADD COLUMN districts_json TEXT NOT NULL DEFAULT '[]';");
    changed = true;
  }

  const defaultCountryConfigs: Array<{
    en: string;
    bn: string;
    code: string;
    dial: string;
    placeholder: string;
    divisions: string[];
    districts: string[];
    order: number;
  }> = [
    {
      en: "Bangladesh",
      bn: "বাংলাদেশ",
      code: "BD",
      dial: "+880",
      placeholder: "+88017XXXXXXXX",
      divisions: [...BD_DIVISIONS],
      districts: [...BD_DISTRICTS],
      order: 1,
    },
    {
      en: "United Kingdom",
      bn: "যুক্তরাজ্য",
      code: "GB",
      dial: "+44",
      placeholder: "+447700900077",
      divisions: ["England", "Scotland", "Wales", "Northern Ireland"],
      districts: ["London", "Birmingham", "Manchester", "Leeds", "Bradford"],
      order: 2,
    },
    {
      en: "United States",
      bn: "যুক্তরাষ্ট্র",
      code: "US",
      dial: "+1",
      placeholder: "+12025550142",
      divisions: ["New York", "California", "Texas", "Michigan", "New Jersey"],
      districts: ["New York City", "Buffalo", "Los Angeles", "Houston", "Detroit"],
      order: 3,
    },
    {
      en: "Canada",
      bn: "কানাডা",
      code: "CA",
      dial: "+1",
      placeholder: "+14165550199",
      divisions: ["Ontario", "Quebec", "British Columbia", "Alberta"],
      districts: ["Toronto", "Montreal", "Vancouver", "Calgary", "Ottawa"],
      order: 4,
    },
    {
      en: "United Arab Emirates",
      bn: "সংযুক্ত আরব আমিরাত",
      code: "AE",
      dial: "+971",
      placeholder: "+971501234567",
      divisions: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"],
      districts: ["Dubai", "Abu Dhabi", "Sharjah", "Al Ain"],
      order: 5,
    },
    {
      en: "Saudi Arabia",
      bn: "সৌদি আরব",
      code: "SA",
      dial: "+966",
      placeholder: "+966501234567",
      divisions: ["Riyadh", "Makkah", "Madinah", "Eastern Province"],
      districts: ["Riyadh", "Jeddah", "Makkah", "Dammam"],
      order: 6,
    },
    {
      en: "Australia",
      bn: "অস্ট্রেলিয়া",
      code: "AU",
      dial: "+61",
      placeholder: "+61412345678",
      divisions: ["New South Wales", "Victoria", "Queensland", "Western Australia"],
      districts: ["Sydney", "Melbourne", "Brisbane", "Perth"],
      order: 7,
    },
    {
      en: "Malaysia",
      bn: "মালয়েশিয়া",
      code: "MY",
      dial: "+60",
      placeholder: "+60123456789",
      divisions: ["Kuala Lumpur", "Selangor", "Penang", "Johor"],
      districts: ["Kuala Lumpur", "Petaling Jaya", "George Town", "Johor Bahru"],
      order: 8,
    },
  ];

  const countryCountRow = db
    .prepare("SELECT COUNT(*) as cnt FROM countries")
    .get() as { cnt: number };
  if (Number(countryCountRow.cnt) === 0) {
    const insertCountry = db.prepare(
      `INSERT INTO countries (name_en, name_bn, code, dial_code, phone_placeholder, divisions_json, districts_json, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    for (const c of defaultCountryConfigs) {
      insertCountry.run(
        c.en,
        c.bn,
        c.code,
        c.dial,
        c.placeholder,
        JSON.stringify(c.divisions),
        JSON.stringify(c.districts),
        c.order
      );
    }
    changed = true;
  } else {
    const updateMeta = db.prepare(
      `UPDATE countries
       SET dial_code = ?, phone_placeholder = ?, divisions_json = ?, districts_json = ?
       WHERE name_en = ? AND (divisions_json = '[]' OR divisions_json IS NULL)`
    );
    for (const c of defaultCountryConfigs) {
      const r = updateMeta.run(
        c.dial,
        c.placeholder,
        JSON.stringify(c.divisions),
        JSON.stringify(c.districts),
        c.en
      );
      if (Number(r.changes) > 0) changed = true;
    }
    // Ensure Bangladesh always has all 8 divisions & 64 districts
    const bdRow = db
      .prepare("SELECT districts_json FROM countries WHERE name_en = 'Bangladesh'")
      .get() as { districts_json: string } | undefined;
    if (bdRow) {
      try {
        const parsed = JSON.parse(bdRow.districts_json) as unknown[];
        if (!Array.isArray(parsed) || parsed.length < BD_DISTRICTS.length) {
          db.prepare(
            "UPDATE countries SET divisions_json = ?, districts_json = ? WHERE name_en = 'Bangladesh'"
          ).run(JSON.stringify(BD_DIVISIONS), JSON.stringify(BD_DISTRICTS));
          changed = true;
        }
      } catch {
        db.prepare(
          "UPDATE countries SET divisions_json = ?, districts_json = ? WHERE name_en = 'Bangladesh'"
        ).run(JSON.stringify(BD_DIVISIONS), JSON.stringify(BD_DISTRICTS));
        changed = true;
      }
    }
  }

  const partnerCountRow = db
    .prepare("SELECT COUNT(*) as cnt FROM partners")
    .get() as { cnt: number };
  if (Number(partnerCountRow.cnt) === 0) {
    const insertPartner = db.prepare(
      `INSERT INTO partners (partner_code, name, partner_type, phone, email, country, division, district, thana, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    );
    const seedPartners: Array<[string, string, PartnerType, string, string, string, string, string, string]> = [
      [
        "CP-BD-01",
        "MatrimonyBD National Channel Partner",
        "Channel Partner",
        "+8809638088088",
        "channel-bd@matrimonybd.example",
        "Bangladesh",
        "",
        "",
        "",
      ],
      [
        "DP-DHK-01",
        "Dhaka Divisional Partner Desk",
        "Divisional Partner",
        "+8801711220011",
        "dhaka-div@matrimonybd.example",
        "Bangladesh",
        "Dhaka",
        "",
        "",
      ],
      [
        "BP-DHK-DNM",
        "Dhanmondi & Gulshan Branch Partner",
        "Branch Partner",
        "+8801711220022",
        "dhanmondi-branch@matrimonybd.example",
        "Bangladesh",
        "Dhaka",
        "Dhaka",
        "Dhanmondi, Gulshan, Banani, Uttara",
      ],
      [
        "BP-CTG-01",
        "Chattogram Metro Branch Partner",
        "Branch Partner",
        "+8801811220033",
        "ctg-branch@matrimonybd.example",
        "Bangladesh",
        "Chattogram",
        "Chattogram",
        "Khulshi, Panchlaish, Kotwali",
      ],
    ];
    for (const p of seedPartners) {
      insertPartner.run(...p);
    }
    changed = true;
  }

  // Ensure every Bangladesh Division has at least one active Divisional Partner for auto-assignment
  const divisionPartnerDefaults: Array<[string, string, string, string, string]> = [
    ["DP-DHK-01", "Dhaka Divisional Partner Desk", "+8801711220011", "dhaka-div@matrimonybd.example", "Dhaka"],
    ["DP-CTG-01", "Chattogram Divisional Partner Desk", "+8801811220012", "ctg-div@matrimonybd.example", "Chattogram"],
    ["DP-SYL-01", "Sylhet Divisional Partner Desk", "+8801711220013", "sylhet-div@matrimonybd.example", "Sylhet"],
    ["DP-RAJ-01", "Rajshahi Divisional Partner Desk", "+8801711220014", "rajshahi-div@matrimonybd.example", "Rajshahi"],
    ["DP-KHL-01", "Khulna Divisional Partner Desk", "+8801711220015", "khulna-div@matrimonybd.example", "Khulna"],
    ["DP-BAR-01", "Barishal Divisional Partner Desk", "+8801711220016", "barishal-div@matrimonybd.example", "Barishal"],
    ["DP-RNG-01", "Rangpur Divisional Partner Desk", "+8801711220017", "rangpur-div@matrimonybd.example", "Rangpur"],
    ["DP-MYM-01", "Mymensingh Divisional Partner Desk", "+8801711220018", "mymensingh-div@matrimonybd.example", "Mymensingh"],
  ];

  for (const [code, name, phone, email, div] of divisionPartnerDefaults) {
    const existsDiv = db
      .prepare(
        "SELECT id FROM partners WHERE LOWER(country) = 'bangladesh' AND LOWER(division) = LOWER(?) AND (district = '' OR district IS NULL)"
      )
      .get(div);
    if (!existsDiv) {
      const codeClash = db
        .prepare("SELECT id FROM partners WHERE partner_code = ?")
        .get(code);
      const safeCode = codeClash ? `${code}-AUTO` : code;
      db.prepare(
        `INSERT INTO partners (partner_code, name, partner_type, phone, email, country, division, district, thana, is_active)
         VALUES (?, ?, 'Divisional Partner', ?, ?, 'Bangladesh', ?, '', '', 1)`
      ).run(safeCode, name, phone, email, div);
      changed = true;
    }
  }

  // Ensure every partner with an email has a partner login user account (default demo password: partner1234)
  const partnerRowsAll = db
    .prepare("SELECT id, email, phone FROM partners WHERE email != ''")
    .all() as Array<{ id: number; email: string; phone: string }>;
  for (const pt of partnerRowsAll) {
    const cleanEmail = pt.email.trim().toLowerCase();
    if (!cleanEmail) continue;
    const existingLogin = db
      .prepare("SELECT id, partner_id, role FROM users WHERE LOWER(email) = ? OR partner_id = ?")
      .get(cleanEmail, pt.id) as { id: number; partner_id: number | null; role: string } | undefined;
    if (!existingLogin) {
      const phoneTaken = db
        .prepare("SELECT id FROM users WHERE phone = ?")
        .get(pt.phone);
      const partnerPhone = phoneTaken ? `${pt.phone}-${pt.id}` : pt.phone;
      db.prepare(
        `INSERT INTO users (email, phone, password_hash, role, partner_id, interests_remaining, contacts_remaining)
         VALUES (?, ?, ?, 'partner', ?, 0, 0)`
      ).run(cleanEmail, partnerPhone, hashPassword("partner1234"), pt.id);
      changed = true;
    } else if (existingLogin.role === "partner" && !existingLogin.partner_id) {
      db.prepare("UPDATE users SET partner_id = ? WHERE id = ?").run(pt.id, existingLogin.id);
      changed = true;
    }
  }

  // Auto-assign partner to any existing profile without one
  const unassigned = db
    .prepare(
      "SELECT id, country, division, district, thana FROM profiles WHERE assigned_partner_id IS NULL"
    )
    .all();
  for (const p of unassigned) {
    const matched = findMatchingPartner(db, {
      country: String(p.country ?? "Bangladesh"),
      division: String(p.division ?? ""),
      district: String(p.district ?? ""),
      thana: String(p.thana ?? ""),
    });
    if (matched) {
      db.prepare("UPDATE profiles SET assigned_partner_id = ? WHERE id = ?").run(
        matched.id,
        Number(p.id)
      );
      changed = true;
    }
  }

  const adminRow = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!adminRow) {
    const adminHash = hashPassword("admin1234");
    db.prepare(
      `INSERT INTO users (email, phone, password_hash, role, interests_remaining, contacts_remaining)
       VALUES (?, ?, ?, 'admin', 999, 999)`
    ).run("admin@demo.bd", "+8801700000000", adminHash);
    changed = true;
  }

  return changed;
}

function seedPackages(db: DatabaseSync) {
  const insertPkg = db.prepare(`
    INSERT INTO packages (
      slug, name_en, name_bn, duration_days, price_bdt,
      interests_quota, contacts_quota, badge_en, badge_bn,
      features_en, features_bn, is_popular
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const pkgs = [
    {
      slug: "weekly",
      name_en: "Weekly Starter",
      name_bn: "সাপ্তাহিক প্যাকেজ",
      duration_days: 7,
      price_bdt: 299,
      interests_quota: 8,
      contacts_quota: 5,
      badge_en: "7 Days Trial",
      badge_bn: "৭ দিনের ট্রায়াল",
      features_en: [
        "Send up to 8 Interests",
        "Unlock 5 Direct Contacts",
        "7 Days Full Profile Access",
        "Direct Chat with Accepted Matches",
      ],
      features_bn: [
        "৮টি প্রোফাইলে ইন্টারেস্ট পাঠান",
        "৫টি সরাসরি কন্টাক্ট আনলক করুন",
        "৭ দিন সম্পূর্ণ প্রোফাইল অ্যাক্সেস",
        "অ্যাকসেপ্টেড ম্যাচের সাথে চ্যাট সুবিধা",
      ],
      is_popular: 0,
    },
    {
      slug: "1-month",
      name_en: "1 Month Silver",
      name_bn: "১ মাসের সিলভার প্যাকেজ",
      duration_days: 30,
      price_bdt: 699,
      interests_quota: 20,
      contacts_quota: 12,
      badge_en: "30 Days",
      badge_bn: "৩০ দিন",
      features_en: [
        "Send up to 20 Interests",
        "Unlock 12 Direct Contacts",
        "30 Days Validity",
        "Priority Verification Review",
      ],
      features_bn: [
        "২০টি প্রোফাইলে ইন্টারেস্ট পাঠান",
        "১২টি সরাসরি কন্টাক্ট আনলক করুন",
        "৩০ দিন মেয়াদ",
        "অগ্রাধিকার ভিত্তিতে ভেরিফিকেশন",
      ],
      is_popular: 0,
    },
    {
      slug: "3-months",
      name_en: "3 Months Gold",
      name_bn: "৩ মাসের গোল্ড প্যাকেজ",
      duration_days: 90,
      price_bdt: 1499,
      interests_quota: 50,
      contacts_quota: 30,
      badge_en: "Most Popular",
      badge_bn: "সবচেয়ে জনপ্রিয়",
      features_en: [
        "Send up to 50 Interests",
        "Unlock 30 Direct Contacts",
        "90 Days Validity",
        "Featured Biodata Boost",
        "Unlimited Messages with Matches",
      ],
      features_bn: [
        "৫০টি প্রোফাইলে ইন্টারেস্ট পাঠান",
        "৩০টি সরাসরি কন্টাক্ট আনলক করুন",
        "৯০ দিন মেয়াদ",
        "বায়োডাটা ফিচার্ড বুস্ট",
        "ম্যাচদের সাথে আনলিমিটেড মেসেজিং",
      ],
      is_popular: 1,
    },
    {
      slug: "6-months",
      name_en: "6 Months Platinum",
      name_bn: "৬ মাসের প্ল্যাটিনাম প্যাকেজ",
      duration_days: 180,
      price_bdt: 2499,
      interests_quota: 100,
      contacts_quota: 60,
      badge_en: "Best Value",
      badge_bn: "সেরা ভ্যালু",
      features_en: [
        "Send up to 100 Interests",
        "Unlock 60 Direct Contacts",
        "180 Days Validity",
        "Dedicated Family Support Desk",
        "Top Search Placement",
      ],
      features_bn: [
        "১০০টি প্রোফাইলে ইন্টারেস্ট পাঠান",
        "৬০টি সরাসরি কন্টাক্ট আনলক করুন",
        "১৮০ দিন মেয়াদ",
        "পারিবারিক সাপোর্ট ডেস্ক সুবিধা",
        "সার্চ রেজাল্টে শীর্ষ অবস্থান",
      ],
      is_popular: 0,
    },
    {
      slug: "12-months",
      name_en: "12 Months Royal",
      name_bn: "১২ মাসের রয়্যাল প্যাকেজ",
      duration_days: 365,
      price_bdt: 3999,
      interests_quota: 200,
      contacts_quota: 120,
      badge_en: "Annual Plan",
      badge_bn: "বার্ষিক প্ল্যান",
      features_en: [
        "Send up to 200 Interests",
        "Unlock 120 Direct Contacts",
        "365 Days Full Membership",
        "VIP Verified Matchmaker Badge",
        "Priority Customer Care",
      ],
      features_bn: [
        "২০০টি প্রোফাইলে ইন্টারেস্ট পাঠান",
        "১২০টি সরাসরি কন্টাক্ট আনলক করুন",
        "৩৬৫ দিন পূর্ণ মেম্বারশিপ",
        "ভিআইপি ভেরিফায়েড ব্যাজ",
        "অগ্রাধিকার কাস্টমার কেয়ার",
      ],
      is_popular: 0,
    },
  ];

  for (const p of pkgs) {
    insertPkg.run(
      p.slug,
      p.name_en,
      p.name_bn,
      p.duration_days,
      p.price_bdt,
      p.interests_quota,
      p.contacts_quota,
      p.badge_en,
      p.badge_bn,
      JSON.stringify(p.features_en),
      JSON.stringify(p.features_bn),
      p.is_popular
    );
  }
}

function seedUsersAndProfiles(db: DatabaseSync) {
  const demoPassHash = hashPassword("demo1234");
  const goldPkg = db.prepare("SELECT id FROM packages WHERE slug = '3-months'").get() as {
    id: number;
  };
  const silverPkg = db.prepare("SELECT id FROM packages WHERE slug = '1-month'").get() as {
    id: number;
  };

  const expires90 = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const expires30 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const insertUser = db.prepare(`
    INSERT INTO users (
      email, phone, password_hash, role, active_package_id,
      package_expires_at, interests_remaining, contacts_remaining
    ) VALUES (?, ?, ?, 'user', ?, ?, ?, ?)
  `);

  const insertProfile = db.prepare(`
    INSERT INTO profiles (
      user_id, biodata_code, full_name, gender, managed_by, date_of_birth, age,
      marital_status, height, religion, sect_caste, mother_tongue,
      division, district, current_city, hometown,
      education_level, education_detail, profession, company_org, monthly_income,
      family_type, father_occupation, mother_occupation, siblings,
      about_me, partner_expectations, partner_age_min, partner_age_max, partner_districts,
      avatar_variant, photo_privacy, phone_verified, nid_verified, face_verified, is_featured
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?
    )
  `);

  const seedMembers = [
    {
      email: "groom@demo.bd",
      phone: "+8801711001001",
      pkgId: goldPkg.id,
      expires: expires90,
      interests: 45,
      contacts: 28,
      biodata_code: "MBD-1001",
      full_name: "Tanvir Ahmed Chowdhury",
      gender: "Groom",
      managed_by: "Self",
      dob: "1997-04-14",
      age: 29,
      marital_status: "Never Married",
      height: "5' 10\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Dhaka",
      district: "Dhaka",
      current_city: "Dhanmondi, Dhaka",
      hometown: "Sylhet",
      education_level: "MBBS / Engineering",
      education_detail: "B.Sc. in CSE, BUET",
      profession: "Senior Software Engineer",
      company_org: "Pathao / Fintech Lead",
      monthly_income: "৳1,85,000+",
      family_type: "Nuclear Family",
      father_occupation: "Retired Govt. Officer (Joint Secretary)",
      mother_occupation: "Homemaker",
      siblings: "1 younger sister (University student)",
      about_me:
        "Calm, family-oriented software engineer raised in Dhaka with roots in Sylhet. Enjoy traveling, reading, and balanced religious & modern values.",
      partner_expectations:
        "Looking for an educated, kind-hearted, and respectful life partner from a good family who values mutual trust.",
      partner_age_min: 22,
      partner_age_max: 27,
      partner_districts: "Dhaka, Sylhet, Chattogram",
      avatar_variant: "groom-1",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 1,
    },
    {
      email: "bride@demo.bd",
      phone: "+8801711001002",
      pkgId: silverPkg.id,
      expires: expires30,
      interests: 18,
      contacts: 11,
      biodata_code: "MBD-1002",
      full_name: "Nusrat Jahan Mim",
      gender: "Bride",
      managed_by: "Parents",
      dob: "2000-08-22",
      age: 26,
      marital_status: "Never Married",
      height: "5' 4\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Dhaka",
      district: "Dhaka",
      current_city: "Uttara, Dhaka",
      hometown: "Cumilla",
      education_level: "MBBS / Engineering",
      education_detail: "MBBS, Dhaka Medical College",
      profession: "Medical Officer (Doctor)",
      company_org: "Square Hospital Dhaka",
      monthly_income: "৳85,000+",
      family_type: "Nuclear Family",
      father_occupation: "Businessman (Textile Exports)",
      mother_occupation: "School Principal",
      siblings: "1 elder brother (Settled in Canada)",
      about_me:
        "Compassionate physician who loves family gatherings, cooking traditional Bengali dishes, and maintaining a warm home environment.",
      partner_expectations:
        "Seeking an honest, well-educated, and practicing Muslim groom settled in Dhaka or abroad with strong family values.",
      partner_age_min: 27,
      partner_age_max: 33,
      partner_districts: "Dhaka, Cumilla, Chattogram",
      avatar_variant: "bride-1",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 1,
    },
    {
      email: "farhana.sylhet@demo.bd",
      phone: "+8801711001003",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1003",
      full_name: "Farhana Rahman",
      gender: "Bride",
      managed_by: "Guardian",
      dob: "2001-01-12",
      age: 25,
      marital_status: "Never Married",
      height: "5' 3\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Sylhet",
      district: "Sylhet",
      current_city: "Zindabazar, Sylhet",
      hometown: "Sylhet",
      education_level: "Master's / MBA",
      education_detail: "M.Sc. in Economics, SUST",
      profession: "University Lecturer",
      company_org: "Leading Private University, Sylhet",
      monthly_income: "৳65,000+",
      family_type: "Joint Family",
      father_occupation: "Tea Estate Consultant",
      mother_occupation: "Homemaker",
      siblings: "2 brothers (Both married)",
      about_me:
        "Academic and thoughtful person from a respected Sylheti family. Enjoys literature, teaching, and quiet evenings with family.",
      partner_expectations:
        "Prefer a well-settled, courteous groom with a Master's degree or equivalent profession.",
      partner_age_min: 27,
      partner_age_max: 34,
      partner_districts: "Sylhet, Dhaka, Moulvibazar",
      avatar_variant: "bride-2",
      photo_privacy: "protected",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 1,
    },
    {
      email: "rafiq.bcs@demo.bd",
      phone: "+8801711001004",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1004",
      full_name: "Mahmudul Hasan Rafiq",
      gender: "Groom",
      managed_by: "Parents",
      dob: "1995-11-05",
      age: 31,
      marital_status: "Never Married",
      height: "5' 9\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Rajshahi",
      district: "Rajshahi",
      current_city: "Motijheel, Dhaka",
      hometown: "Rajshahi",
      education_level: "Master's / MBA",
      education_detail: "MSS in Public Administration, Dhaka University",
      profession: "BCS Administration Cadre",
      company_org: "Ministry of Public Administration",
      monthly_income: "Govt. Grade-9 + Benefits",
      family_type: "Nuclear Family",
      father_occupation: "Professor, Rajshahi University",
      mother_occupation: "College Lecturer",
      siblings: "No siblings",
      about_me:
        "Dedicated civil servant originally from Rajshahi, currently posted in Dhaka. Simple lifestyle, deeply respectful of elders.",
      partner_expectations:
        "Looking for a gentle, educated bride from a cultured family ready to build a peaceful life together.",
      partner_age_min: 22,
      partner_age_max: 28,
      partner_districts: "Dhaka, Rajshahi, Bogura",
      avatar_variant: "groom-2",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 1,
    },
    {
      email: "ananya.ctg@demo.bd",
      phone: "+8801711001005",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1005",
      full_name: "Ananya Sen Gupta",
      gender: "Bride",
      managed_by: "Parents",
      dob: "1999-06-18",
      age: 27,
      marital_status: "Never Married",
      height: "5' 5\"",
      religion: "Hinduism",
      sect_caste: "Baidya",
      mother_tongue: "Bengali",
      division: "Chattogram",
      district: "Chattogram",
      current_city: "Nasirabad, Chattogram",
      hometown: "Chattogram",
      education_level: "MBBS / Engineering",
      education_detail: "B.Arch, CUET",
      profession: "Architect & Interior Designer",
      company_org: "Studio Bay Design",
      monthly_income: "৳90,000+",
      family_type: "Nuclear Family",
      father_occupation: "Chartered Accountant",
      mother_occupation: "Music Teacher",
      siblings: "1 younger brother (Studying Engineering)",
      about_me:
        "Creative architect who blends modern aesthetics with cultural heritage. Loves Rabindra Sangeet, art, and travel.",
      partner_expectations:
        "Looking for an understanding, career-oriented Hindu groom with progressive thinking and family warmth.",
      partner_age_min: 27,
      partner_age_max: 33,
      partner_districts: "Chattogram, Dhaka",
      avatar_variant: "bride-3",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 1,
    },
    {
      email: "arjun.dhaka@demo.bd",
      phone: "+8801711001006",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1006",
      full_name: "Arjun Chakraborty",
      gender: "Groom",
      managed_by: "Self",
      dob: "1996-02-10",
      age: 30,
      marital_status: "Never Married",
      height: "5' 11\"",
      religion: "Hinduism",
      sect_caste: "Brahmin",
      mother_tongue: "Bengali",
      division: "Dhaka",
      district: "Dhaka",
      current_city: "Banani, Dhaka",
      hometown: "Mymensingh",
      education_level: "Master's / MBA",
      education_detail: "MBA, IBA Dhaka University",
      profession: "Corporate Banker (AVP)",
      company_org: "BRAC Bank PLC",
      monthly_income: "৳1,60,000+",
      family_type: "Nuclear Family",
      father_occupation: "Senior Advocate, Supreme Court",
      mother_occupation: "Homemaker",
      siblings: "1 elder sister (Doctor)",
      about_me:
        "Friendly, disciplined banking professional based in Dhaka. Passionate about cricket, photography, and family traditions.",
      partner_expectations:
        "Seeking a kind, educated partner who values career balance and strong family bonds.",
      partner_age_min: 23,
      partner_age_max: 29,
      partner_districts: "Dhaka, Chattogram, Mymensingh",
      avatar_variant: "groom-3",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 1,
    },
    {
      email: "sadia.khulna@demo.bd",
      phone: "+8801711001007",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1007",
      full_name: "Sadia Afrin Tasnim",
      gender: "Bride",
      managed_by: "Sibling",
      dob: "1998-09-30",
      age: 28,
      marital_status: "Divorced",
      height: "5' 4\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Khulna",
      district: "Khulna",
      current_city: "Mirpur DOHS, Dhaka",
      hometown: "Khulna",
      education_level: "Master's / MBA",
      education_detail: "BBA & MBA, North South University",
      profession: "HR Business Partner",
      company_org: "Multinational Telecom",
      monthly_income: "৳1,10,000+",
      family_type: "Nuclear Family",
      father_occupation: "Retired Bank Manager",
      mother_occupation: "Homemaker",
      siblings: "1 elder brother (Software Architect)",
      about_me:
        "Independent, warm-hearted HR professional (no children from brief past marriage). Looking forward to a respectful fresh start.",
      partner_expectations:
        "Looking for a mature, empathetic, and honest companion who values sincerity and mutual respect.",
      partner_age_min: 28,
      partner_age_max: 37,
      partner_districts: "Dhaka, Khulna, Jashore",
      avatar_variant: "bride-4",
      photo_privacy: "protected",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 0,
      is_featured: 0,
    },
    {
      email: "faisal.ctg@demo.bd",
      phone: "+8801711001008",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1008",
      full_name: "Faisal Bin Karim",
      gender: "Groom",
      managed_by: "Parents",
      dob: "1994-07-19",
      age: 32,
      marital_status: "Never Married",
      height: "5' 10\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Chattogram",
      district: "Chattogram",
      current_city: "Khulshi, Chattogram",
      hometown: "Chattogram",
      education_level: "MBBS / Engineering",
      education_detail: "B.Sc. in Mechanical Engineering, KUET",
      profession: "Marine & Industrial Project Manager",
      company_org: "Chattogram Port Logistics Group",
      monthly_income: "৳2,10,000+",
      family_type: "Joint Family",
      father_occupation: "Industrialist",
      mother_occupation: "Homemaker",
      siblings: "1 brother, 1 sister (Both married)",
      about_me:
        "Responsible and grounded engineer working in Chattogram's maritime sector. Enjoys fitness, community work, and family dinners.",
      partner_expectations:
        "Prefer a modest, educated bride from a respected family in Chattogram or Dhaka.",
      partner_age_min: 22,
      partner_age_max: 28,
      partner_districts: "Chattogram, Dhaka, Cox's Bazar",
      avatar_variant: "groom-4",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 1,
    },
    {
      email: "meher.barishal@demo.bd",
      phone: "+8801711001009",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1009",
      full_name: "Meher Nigar",
      gender: "Bride",
      managed_by: "Self",
      dob: "2002-03-08",
      age: 24,
      marital_status: "Never Married",
      height: "5' 2\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Barishal",
      district: "Barishal",
      current_city: "Mohakhali, Dhaka",
      hometown: "Barishal",
      education_level: "Bachelor's / Honors",
      education_detail: "B.Pharm, East West University",
      profession: "Clinical Pharmacist",
      company_org: "Incepta Pharmaceuticals",
      monthly_income: "৳55,000+",
      family_type: "Nuclear Family",
      father_occupation: "Senior Engineer (LGED)",
      mother_occupation: "High School Teacher",
      siblings: "1 younger sister",
      about_me:
        "Cheerful pharmacist working in Dhaka. Loves gardening, baking, and staying close to family roots.",
      partner_expectations:
        "Looking for an honest, supportive partner with steady career and good character.",
      partner_age_min: 26,
      partner_age_max: 32,
      partner_districts: "Dhaka, Barishal, Cumilla",
      avatar_variant: "bride-1",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 0,
      face_verified: 1,
      is_featured: 0,
    },
    {
      email: "dipankar.rangpur@demo.bd",
      phone: "+8801711001010",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1010",
      full_name: "Dipankar Barua",
      gender: "Groom",
      managed_by: "Self",
      dob: "1996-12-03",
      age: 29,
      marital_status: "Never Married",
      height: "5' 8\"",
      religion: "Buddhism",
      sect_caste: "Theravada",
      mother_tongue: "Bengali",
      division: "Chattogram",
      district: "Cox's Bazar",
      current_city: "Gulshan, Dhaka",
      hometown: "Cox's Bazar",
      education_level: "PhD / Postdoc",
      education_detail: "PhD in Data Science (Malaysia) / B.Sc. CU",
      profession: "Lead AI & Data Scientist",
      company_org: "Global Analytics Firm",
      monthly_income: "৳2,40,000+",
      family_type: "Nuclear Family",
      father_occupation: "Retired Bank Official",
      mother_occupation: "Homemaker",
      siblings: "1 elder sister",
      about_me:
        "Peace-loving researcher and data scientist working in Dhaka. Values mindfulness, learning, and kindness.",
      partner_expectations:
        "Seeking an educated, compassionate partner from a respectful family.",
      partner_age_min: 22,
      partner_age_max: 29,
      partner_districts: "Any",
      avatar_variant: "groom-1",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 0,
    },
    {
      email: "rebecca.dhaka@demo.bd",
      phone: "+8801711001011",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1011",
      full_name: "Rebecca Gomes",
      gender: "Bride",
      managed_by: "Parents",
      dob: "1999-10-15",
      age: 27,
      marital_status: "Never Married",
      height: "5' 5\"",
      religion: "Christianity",
      sect_caste: "Catholic",
      mother_tongue: "Bengali",
      division: "Dhaka",
      district: "Gazipur",
      current_city: "Farmgate, Dhaka",
      hometown: "Gazipur",
      education_level: "Master's / MBA",
      education_detail: "MA in English Literature, Jahangirnagar University",
      profession: "Development Sector Specialist",
      company_org: "International NGO (BRAC / UNICEF Partner)",
      monthly_income: "৳95,000+",
      family_type: "Nuclear Family",
      father_occupation: "School Principal",
      mother_occupation: "Senior Nurse",
      siblings: "1 brother (Airline Engineer)",
      about_me:
        "Warm, community-driven NGO specialist from Gazipur. Enjoys music, volunteering, and family celebrations.",
      partner_expectations:
        "Looking for a kind, sincere Christian groom with strong family values and stable profession.",
      partner_age_min: 27,
      partner_age_max: 34,
      partner_districts: "Dhaka, Gazipur, Chattogram",
      avatar_variant: "bride-2",
      photo_privacy: "public",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 0,
    },
    {
      email: "zahid.rangpur@demo.bd",
      phone: "+8801711001012",
      pkgId: null,
      expires: null,
      interests: 2,
      contacts: 0,
      biodata_code: "MBD-1012",
      full_name: "Dr. Zahidul Islam",
      gender: "Groom",
      managed_by: "Guardian",
      dob: "1993-05-25",
      age: 33,
      marital_status: "Widowed",
      height: "5' 11\"",
      religion: "Islam",
      sect_caste: "Sunni",
      mother_tongue: "Bengali",
      division: "Rangpur",
      district: "Rangpur",
      current_city: "Rangpur Sadar",
      hometown: "Dinajpur",
      education_level: "MBBS / Engineering",
      education_detail: "MBBS, FCPS (Medicine)",
      profession: "Assistant Professor & Consultant",
      company_org: "Rangpur Medical College Hospital",
      monthly_income: "৳1,75,000+",
      family_type: "Joint Family",
      father_occupation: "Retired District Judge",
      mother_occupation: "Homemaker",
      siblings: "2 sisters (Married)",
      about_me:
        "Compassionate medicine specialist dedicated to serving patients in northern Bangladesh. Calm, grounded, and family-focused.",
      partner_expectations:
        "Seeking an understanding, kind-hearted partner who values empathy and family harmony.",
      partner_age_min: 24,
      partner_age_max: 32,
      partner_districts: "Rangpur, Dinajpur, Rajshahi, Dhaka",
      avatar_variant: "groom-2",
      photo_privacy: "protected",
      phone_verified: 1,
      nid_verified: 1,
      face_verified: 1,
      is_featured: 0,
    },
  ];

  const userIds: number[] = [];
  const profileIds: number[] = [];

  for (const m of seedMembers) {
    const res = insertUser.run(
      m.email,
      m.phone,
      demoPassHash,
      m.pkgId,
      m.expires,
      m.interests,
      m.contacts
    );
    const uid = Number(res.lastInsertRowid);
    userIds.push(uid);

    const pRes = insertProfile.run(
      uid,
      m.biodata_code,
      m.full_name,
      m.gender,
      m.managed_by,
      m.dob,
      m.age,
      m.marital_status,
      m.height,
      m.religion,
      m.sect_caste,
      m.mother_tongue,
      m.division,
      m.district,
      m.current_city,
      m.hometown,
      m.education_level,
      m.education_detail,
      m.profession,
      m.company_org,
      m.monthly_income,
      m.family_type,
      m.father_occupation,
      m.mother_occupation,
      m.siblings,
      m.about_me,
      m.partner_expectations,
      m.partner_age_min,
      m.partner_age_max,
      m.partner_districts,
      m.avatar_variant,
      m.photo_privacy,
      m.phone_verified,
      m.nid_verified,
      m.face_verified,
      m.is_featured
    );
    profileIds.push(Number(pRes.lastInsertRowid));
  }

  // Seed some realistic shortlist, interest, and message records between demo users
  // userIds[0] = Tanvir (Groom), userIds[1] = Nusrat (Bride)
  db.prepare("INSERT INTO shortlists (user_id, profile_id) VALUES (?, ?)").run(
    userIds[0],
    profileIds[1]
  );
  db.prepare("INSERT INTO shortlists (user_id, profile_id) VALUES (?, ?)").run(
    userIds[0],
    profileIds[2]
  );
  db.prepare("INSERT INTO shortlists (user_id, profile_id) VALUES (?, ?)").run(
    userIds[1],
    profileIds[0]
  );

  // Tanvir sent interest to Nusrat (accepted) and Farhana (pending)
  db.prepare(
    "INSERT INTO interests (sender_user_id, receiver_profile_id, status, note) VALUES (?, ?, 'accepted', ?)"
  ).run(
    userIds[0],
    profileIds[1],
    "Assalamu Alaikum, our families share similar values and would love to connect respectfully."
  );
  db.prepare(
    "INSERT INTO interests (sender_user_id, receiver_profile_id, status, note) VALUES (?, ?, 'pending', ?)"
  ).run(
    userIds[0],
    profileIds[2],
    "Hello, I appreciated your academic background and family profile."
  );

  // Faisal sent interest to Nusrat (pending) so Bride demo dashboard has incoming interest too!
  db.prepare(
    "INSERT INTO interests (sender_user_id, receiver_profile_id, status, note) VALUES (?, ?, 'pending', ?)"
  ).run(
    userIds[7],
    profileIds[1],
    "Assalamu Alaikum, our parents would like to speak with your family regarding marriage."
  );

  // Messages between Tanvir and Nusrat
  db.prepare("INSERT INTO messages (sender_user_id, receiver_user_id, body) VALUES (?, ?, ?)").run(
    userIds[0],
    userIds[1],
    "Assalamu Alaikum! Thank you for accepting our interest. My parents would be glad to speak with your father this weekend."
  );
  db.prepare("INSERT INTO messages (sender_user_id, receiver_user_id, body) VALUES (?, ?, ?)").run(
    userIds[1],
    userIds[0],
    "Walaikum Assalam! Thank you as well. Saturday evening after 7 PM works well for our family."
  );
}

export function mapProfileRow(row: Record<string, unknown>): ProfileRecord {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    biodata_code: String(row.biodata_code),
    full_name: String(row.full_name),
    gender: row.gender as "Groom" | "Bride",
    managed_by: row.managed_by as "Self" | "Parents" | "Guardian" | "Sibling",
    date_of_birth: String(row.date_of_birth),
    age: Number(row.age),
    marital_status: row.marital_status as "Never Married" | "Divorced" | "Widowed",
    height: String(row.height),
    religion: String(row.religion),
    sect_caste: String(row.sect_caste ?? ""),
    mother_tongue: String(row.mother_tongue ?? "Bengali"),
    country: String(row.country ?? "Bangladesh"),
    division: String(row.division),
    district: String(row.district),
    thana: String(row.thana ?? ""),
    current_city: String(row.current_city),
    hometown: String(row.hometown),
    education_level: String(row.education_level),
    education_detail: String(row.education_detail),
    profession: String(row.profession),
    company_org: String(row.company_org ?? ""),
    monthly_income: String(row.monthly_income ?? ""),
    family_type: String(row.family_type ?? ""),
    father_occupation: String(row.father_occupation ?? ""),
    mother_occupation: String(row.mother_occupation ?? ""),
    siblings: String(row.siblings ?? ""),
    about_me: String(row.about_me),
    partner_expectations: String(row.partner_expectations),
    partner_age_min: Number(row.partner_age_min),
    partner_age_max: Number(row.partner_age_max),
    partner_districts: String(row.partner_districts),
    avatar_variant: String(row.avatar_variant ?? "rose-1"),
    photo_url: row.photo_url ? String(row.photo_url) : null,
    photo_privacy: (row.photo_privacy as "public" | "protected") ?? "public",
    phone_verified: Boolean(row.phone_verified),
    nid_verified: Boolean(row.nid_verified),
    face_verified: Boolean(row.face_verified),
    is_featured: Boolean(row.is_featured),
    is_suspended: Boolean(row.is_suspended ?? 0),
    assigned_partner_id: row.assigned_partner_id ? Number(row.assigned_partner_id) : null,
    last_active_at: String(row.last_active_at),
    created_at: String(row.created_at),
  };
}

function safeParseList(raw: unknown): string[] {
  try {
    const parsed = JSON.parse(String(raw ?? "[]"));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function mapCountryRow(row: Record<string, unknown>): CountryRecord {
  return {
    id: Number(row.id),
    name_en: String(row.name_en),
    name_bn: String(row.name_bn),
    code: String(row.code ?? ""),
    dial_code: String(row.dial_code ?? "+880"),
    phone_placeholder: String(row.phone_placeholder ?? "+8801XXXXXXXXX"),
    divisions: safeParseList(row.divisions_json),
    districts: safeParseList(row.districts_json),
    is_active: Boolean(row.is_active),
    sort_order: Number(row.sort_order ?? 100),
    created_at: String(row.created_at),
  };
}

export function mapPartnerRow(row: Record<string, unknown>): PartnerRecord {
  return {
    id: Number(row.id),
    partner_code: String(row.partner_code),
    name: String(row.name),
    partner_type: row.partner_type as PartnerType,
    phone: String(row.phone),
    email: String(row.email ?? ""),
    country: String(row.country ?? "Bangladesh"),
    division: String(row.division ?? ""),
    district: String(row.district ?? ""),
    thana: String(row.thana ?? ""),
    is_active: Boolean(row.is_active),
    assigned_count: row.assigned_count !== undefined ? Number(row.assigned_count) : undefined,
    has_login: row.has_login !== undefined ? Boolean(row.has_login) : undefined,
    created_at: String(row.created_at),
  };
}

export function findMatchingPartner(
  db: DatabaseSync,
  loc: { country: string; division?: string; district?: string; thana?: string }
): PartnerRecord | null {
  const rows = db
    .prepare(
      "SELECT * FROM partners WHERE is_active = 1 AND (LOWER(TRIM(country)) = LOWER(TRIM(?)) OR TRIM(country) = '')"
    )
    .all(loc.country || "Bangladesh");

  const partners = rows.map(mapPartnerRow);
  if (partners.length === 0) return null;

  const div = (loc.division || "").trim().toLowerCase();
  const dist = (loc.district || "").trim().toLowerCase();
  const thana = (loc.thana || "").trim().toLowerCase();

  // 1. Exact District + Thana match (Branch Partner)
  if (dist && thana) {
    const exactThana = partners.find((p) => {
      if (p.district.trim().toLowerCase() !== dist) return false;
      const list = p.thana
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      return list.includes(thana);
    });
    if (exactThana) return exactThana;
  }

  // 2. District match (Branch Partner covering whole district or fallback)
  if (dist) {
    const distMatch =
      partners.find(
        (p) => p.district.trim().toLowerCase() === dist && p.thana.trim() === ""
      ) || partners.find((p) => p.district.trim().toLowerCase() === dist);
    if (distMatch) return distMatch;
  }

  // 3. Division / State match (Divisional Partner)
  if (div) {
    const divMatch =
      partners.find(
        (p) => p.division.trim().toLowerCase() === div && p.district.trim() === ""
      ) ||
      partners.find(
        (p) =>
          p.division.trim().toLowerCase() === div &&
          p.partner_type === "Divisional Partner"
      ) ||
      partners.find((p) => p.division.trim().toLowerCase() === div);
    if (divMatch) return divMatch;
  }

  // 4. Country-wide Channel Partner
  const channelMatch =
    partners.find(
      (p) =>
        p.partner_type === "Channel Partner" &&
        p.division.trim() === "" &&
        p.district.trim() === ""
    ) || partners.find((p) => p.partner_type === "Channel Partner");

  return channelMatch || partners[0];
}

export function syncAllProfilePartnerAssignments(db: DatabaseSync): number {
  const rows = db
    .prepare("SELECT id, country, division, district, thana, assigned_partner_id FROM profiles")
    .all() as Array<{
    id: number;
    country: string;
    division: string;
    district: string;
    thana: string;
    assigned_partner_id: number | null;
  }>;

  const updateStmt = db.prepare("UPDATE profiles SET assigned_partner_id = ? WHERE id = ?");
  let updated = 0;

  for (const row of rows) {
    const matched = findMatchingPartner(db, {
      country: row.country || "Bangladesh",
      division: row.division || "",
      district: row.district || "",
      thana: row.thana || "",
    });
    const nextId = matched ? matched.id : null;
    if (nextId !== (row.assigned_partner_id ?? null)) {
      updateStmt.run(nextId, row.id);
      updated++;
    }
  }

  return updated;
}

export function mapPackageRow(row: Record<string, unknown>): PackageRecord {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name_en: String(row.name_en),
    name_bn: String(row.name_bn),
    duration_days: Number(row.duration_days),
    price_bdt: Number(row.price_bdt),
    interests_quota: Number(row.interests_quota),
    contacts_quota: Number(row.contacts_quota),
    badge_en: row.badge_en ? String(row.badge_en) : null,
    badge_bn: row.badge_bn ? String(row.badge_bn) : null,
    features_en: JSON.parse(String(row.features_en)) as string[],
    features_bn: JSON.parse(String(row.features_bn)) as string[],
    is_popular: Boolean(row.is_popular),
  };
}

export function getPublicUserById(db: DatabaseSync, userId: number): UserPublic | null {
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.phone, u.role, u.partner_id, u.active_package_id, u.package_expires_at,
              u.interests_remaining, u.contacts_remaining, u.created_at,
              p.name_en as package_name_en, p.name_bn as package_name_bn
       FROM users u
       LEFT JOIN packages p ON p.id = u.active_package_id
       WHERE u.id = ?`
    )
    .get(userId);
  if (!row) return null;
  return {
    id: Number(row.id),
    email: String(row.email),
    phone: String(row.phone),
    role: String(row.role),
    partner_id: row.partner_id ? Number(row.partner_id) : null,
    active_package_id: row.active_package_id ? Number(row.active_package_id) : null,
    package_name_en: row.package_name_en ? String(row.package_name_en) : null,
    package_name_bn: row.package_name_bn ? String(row.package_name_bn) : null,
    package_expires_at: row.package_expires_at ? String(row.package_expires_at) : null,
    interests_remaining: Number(row.interests_remaining),
    contacts_remaining: Number(row.contacts_remaining),
    created_at: String(row.created_at),
  };
}

export function enrichProfileForViewer(
  db: DatabaseSync,
  profile: ProfileRecord,
  viewerUserId: number | null
): ProfileRecord {
  if (!viewerUserId) return profile;

  const isOwner = profile.user_id === viewerUserId;
  const shortlisted = Boolean(
    db
      .prepare("SELECT id FROM shortlists WHERE user_id = ? AND profile_id = ?")
      .get(viewerUserId, profile.id)
  );
  const sentInterest = db
    .prepare("SELECT status FROM interests WHERE sender_user_id = ? AND receiver_profile_id = ?")
    .get(viewerUserId, profile.id) as { status: string } | undefined;

  const viewerProfile = db
    .prepare("SELECT id FROM profiles WHERE user_id = ?")
    .get(viewerUserId) as { id: number } | undefined;

  const receivedAccepted = viewerProfile
    ? Boolean(
        db
          .prepare(
            "SELECT id FROM interests WHERE sender_user_id = ? AND receiver_profile_id = ? AND status = 'accepted'"
          )
          .get(profile.user_id, viewerProfile.id)
      )
    : false;

  const unlocked = Boolean(
    db
      .prepare("SELECT id FROM contact_unlocks WHERE user_id = ? AND profile_id = ?")
      .get(viewerUserId, profile.id)
  );

  const canSeeContact =
    isOwner || unlocked || sentInterest?.status === "accepted" || receivedAccepted;

  let contact_phone: string | null = null;
  let contact_email: string | null = null;

  if (canSeeContact) {
    const owner = db
      .prepare("SELECT phone, email FROM users WHERE id = ?")
      .get(profile.user_id) as { phone: string; email: string } | undefined;
    if (owner) {
      contact_phone = owner.phone;
      contact_email = owner.email;
    }
  }

  let assigned_partner: PartnerRecord | null = null;
  if (isOwner && profile.assigned_partner_id) {
    const partnerRow = db
      .prepare("SELECT * FROM partners WHERE id = ?")
      .get(profile.assigned_partner_id);
    if (partnerRow) {
      assigned_partner = mapPartnerRow(partnerRow);
    }
  }

  return {
    ...profile,
    is_shortlisted: shortlisted,
    interest_status: (sentInterest?.status as ProfileRecord["interest_status"]) ?? null,
    contact_unlocked: canSeeContact,
    contact_phone,
    contact_email,
    assigned_partner,
  };
}

export function isAdminUser(db: DatabaseSync, userId: number | null): boolean {
  if (!userId) return false;
  const row = db
    .prepare("SELECT role FROM users WHERE id = ?")
    .get(userId) as { role: string } | undefined;
  return row?.role === "admin";
}

export function getPartnerForUserId(
  db: DatabaseSync,
  userId: number | null
): PartnerRecord | null {
  if (!userId) return null;
  const uRow = db
    .prepare("SELECT role, partner_id, email FROM users WHERE id = ?")
    .get(userId) as { role: string; partner_id: number | null; email: string } | undefined;
  if (!uRow || uRow.role !== "partner") return null;

  const partnerRow = uRow.partner_id
    ? db.prepare("SELECT * FROM partners WHERE id = ?").get(uRow.partner_id)
    : db
        .prepare("SELECT * FROM partners WHERE LOWER(email) = LOWER(?) LIMIT 1")
        .get(uRow.email);

  return partnerRow ? mapPartnerRow(partnerRow) : null;
}

export function getSiteSettings(db: DatabaseSync): SiteSettings {
  const rows = db.prepare("SELECT key, value FROM site_settings").all() as Array<{
    key: string;
    value: string;
  }>;
  const result: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    faqs: [...DEFAULT_SITE_SETTINGS.faqs],
  };

  for (const row of rows) {
    if (row.key === "faqs") {
      try {
        const parsed = JSON.parse(row.value) as FaqEntry[];
        if (Array.isArray(parsed)) {
          result.faqs = parsed;
        }
      } catch {
        // ignore invalid json
      }
    } else if (row.key in result) {
      (result as unknown as Record<string, unknown>)[row.key] = String(row.value);
    }
  }

  return result;
}

export function saveSiteSettings(
  db: DatabaseSync,
  patch: Partial<SiteSettings>
): SiteSettings {
  const upsert = db.prepare(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  );

  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (k === "faqs" && Array.isArray(v)) {
      upsert.run("faqs", JSON.stringify(v));
    } else if (k in DEFAULT_SITE_SETTINGS && typeof v === "string") {
      upsert.run(k, v);
    }
  }

  return getSiteSettings(db);
}

export function resetSiteSettings(db: DatabaseSync): SiteSettings {
  db.prepare("DELETE FROM site_settings").run();
  return getSiteSettings(db);
}
