"use client";

import Link from "next/link";
import { Heart, MapPin, Phone, Mail, ShieldCheck } from "lucide-react";
import { useApp } from "./AppProvider";

export function Footer() {
  const { t, lang, settings } = useApp();
  const brandName = lang === "bn" ? settings.brand_name_bn : settings.brand_name_en;
  const aboutText = lang === "bn" ? settings.footer_about_bn : settings.footer_about_en;
  const officeAddress =
    lang === "bn" ? settings.office_address_bn : settings.office_address_en;

  return (
    <footer className="bg-[#1F1622] text-pink-100/80 border-t border-pink-950/40 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="md:col-span-1 space-y-3">
          <div className="flex items-center gap-2">
            {settings.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logo_url}
                alt={brandName}
                className="w-8 h-8 rounded-lg object-contain bg-white p-0.5"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg brand-gradient flex items-center justify-center text-white">
                <Heart className="w-4 h-4 fill-white" />
              </div>
            )}
            <span className="font-bold text-lg text-white">{brandName}</span>
          </div>
          <p className="text-sm leading-relaxed text-pink-100/70">{aboutText}</p>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 bg-emerald-950/50 border border-emerald-800/50 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            {lang === "bn" ? "নিরাপদ ও ভেরিফায়েড প্ল্যাটফর্ম" : "NID & Phone Verified Platform"}
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">{t.footer.linksTitle}</h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/profiles" className="hover:text-[#FF4D8D] transition-colors">
                {t.nav.browse}
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-[#FF4D8D] transition-colors">
                {t.nav.getStarted}
              </Link>
            </li>
            <li>
              <Link href="/packages" className="hover:text-[#FF4D8D] transition-colors">
                {t.nav.packages}
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-[#FF4D8D] transition-colors">
                {t.nav.dashboard}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">{t.footer.policiesTitle}</h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/safety" className="hover:text-[#FF4D8D] transition-colors">
                {lang === "bn" ? "নিরাপত্তা ও যাচাইকরণ নীতি" : "Safety & Verification"}
              </Link>
            </li>
            <li>
              <Link href="/safety#faq" className="hover:text-[#FF4D8D] transition-colors">
                {lang === "bn" ? "সচরাচর প্রশ্নোত্তর (FAQ)" : "Frequently Asked Questions"}
              </Link>
            </li>
            <li>
              <Link href="/safety#privacy" className="hover:text-[#FF4D8D] transition-colors">
                {lang === "bn" ? "প্রাইভেসি ও রিফান্ড পলিসি" : "Privacy & Refund Policy"}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="text-white font-semibold text-sm mb-3">{t.footer.officeTitle}</h4>
          <p className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#FF4D8D] shrink-0 mt-0.5" />
            <span>{officeAddress}</span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#FF4D8D] shrink-0" />
            <a
              href={`tel:${settings.helpline.replace(/\s+/g, "")}`}
              className="hover:text-[#FF4D8D] transition-colors"
            >
              {settings.helpline}
            </a>
          </p>
          <p className="flex items-center gap-2 min-w-0">
            <Mail className="w-4 h-4 text-[#FF4D8D] shrink-0" />
            <a
              href={`mailto:${settings.support_email}`}
              className="break-all hover:text-[#FF4D8D] transition-colors"
            >
              {settings.support_email}
            </a>
          </p>
          {(settings.facebook_url || settings.youtube_url || settings.instagram_url) && (
            <div className="flex flex-wrap gap-2 pt-2 text-xs">
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#FF4D8D] text-white transition-colors"
                >
                  Facebook
                </a>
              )}
              {settings.youtube_url && (
                <a
                  href={settings.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#FF4D8D] text-white transition-colors"
                >
                  YouTube
                </a>
              )}
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#FF4D8D] text-white transition-colors"
                >
                  Instagram
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-pink-100/50">
        © 2026 {brandName}. {settings.copyright_text}
      </div>
    </footer>
  );
}
