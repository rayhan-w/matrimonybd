import type { Metadata } from "next";
import { Hind_Siliguri, Poppins } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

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

export const metadata: Metadata = {
  title: "MatrimonyBD — পাত্র/পাত্রীর সাথে সরাসরি যোগাযোগের বিশ্বস্ত মাধ্যম",
  description:
    "Verified Bangladeshi matrimonial & matchmaking platform with NID & Face verification, protected photos, and transparent membership packages.",
};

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
