import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { ensureDbReady, getSiteSettings } from "@/lib/db";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let baseUrl = DEFAULT_SITE_SETTINGS.seo_canonical_url;
  let profileIds: Array<{ id: number }> = [];

  try {
    await connection();
    const db = await ensureDbReady();
    const settings = getSiteSettings(db);
    baseUrl = settings.seo_canonical_url || baseUrl;
    profileIds = db
      .prepare("SELECT id FROM profiles WHERE is_suspended = 0 ORDER BY id DESC LIMIT 200")
      .all() as Array<{ id: number }>;
  } catch {
    // fallback cleanly
  }

  const cleanBase = baseUrl.replace(/\/+$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${cleanBase}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${cleanBase}/profiles`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${cleanBase}/packages`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${cleanBase}/safety`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${cleanBase}/register`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];

  const profileRoutes: MetadataRoute.Sitemap = profileIds.map((p) => ({
    url: `${cleanBase}/profiles/${p.id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...profileRoutes];
}
