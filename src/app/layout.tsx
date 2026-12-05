import type { Metadata } from "next";
import { Hind_Siliguri, Poppins } from "next/font/google";
import { connection } from "next/server";
import { Suspense } from "react";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ensureDbReady, getSiteSettings } from "@/lib/db";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  let settings = DEFAULT_SITE_SETTINGS;
  try {
    await connection();
    const db = await ensureDbReady();
    settings = getSiteSettings(db);
  } catch {
    // Fallback cleanly if invoked during build shell
  }

  const title = settings.seo_title || DEFAULT_SITE_SETTINGS.seo_title;
  const description = settings.seo_description || DEFAULT_SITE_SETTINGS.seo_description;
  const keywords = settings.seo_keywords
    ? settings.seo_keywords
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;
  const canonicalUrl = settings.seo_canonical_url?.trim() || "https://matrimonybd.vercel.app";
  const allowIndex = settings.seo_robots_index !== "noindex,nofollow";
  const ogImages =
    settings.seo_og_image && settings.seo_og_image.startsWith("http")
      ? [{ url: settings.seo_og_image }]
      : undefined;

  return {
    title,
    description,
    keywords,
    alternates: canonicalUrl ? { canonical: canonicalUrl } : undefined,
    robots: {
      index: allowIndex,
      follow: allowIndex,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: settings.brand_name_en || "MatrimonyBD",
      type: "website",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImages,
    },
    verification: settings.seo_google_verification
      ? { google: settings.seo_google_verification }
      : undefined,
  };
}

async function DynamicMetaMarker() {
  await connection();
  return null;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFBFD] text-[#1F1622]">
        <Suspense fallback={null}>
          <DynamicMetaMarker />
        </Suspense>
        <AppProvider>
          <Suspense fallback={<header className="h-16 bg-white border-b border-pink-100" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
