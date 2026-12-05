import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { ensureDbReady, getSiteSettings } from "@/lib/db";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings";

export default async function robots(): Promise<MetadataRoute.Robots> {
  let settings = DEFAULT_SITE_SETTINGS;
  try {
    await connection();
    const db = await ensureDbReady();
    settings = getSiteSettings(db);
  } catch {
    // fallback cleanly
  }

  const baseUrl = (settings.seo_canonical_url || "https://matrimonybd.vercel.app").replace(
    /\/+$/,
    ""
  );
  const allowIndex = settings.seo_robots_index !== "noindex,nofollow";

  return {
    rules: allowIndex
      ? [
          {
            userAgent: "*",
            allow: "/",
            disallow: ["/admin", "/partner", "/dashboard", "/api/"],
          },
        ]
      : [
          {
            userAgent: "*",
            disallow: "/",
          },
        ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
