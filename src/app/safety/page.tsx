"use client";

import Link from "next/link";
import { BadgeCheck, HelpCircle, Lock, PhoneCall, ScanFace, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function SafetyPage() {
  const { t, lang, settings } = useApp();
  const officeAddress =
    lang === "bn" ? settings.office_address_bn : settings.office_address_en;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
          <ShieldCheck className="w-4 h-4" />
          {lang === "bn" ? "নিরাপত্তা ও বিশ্বাসযোগ্যতা" : "Safety, Verification & Policies"}
        </div>
        <h1 className="text-3xl font-extrabold text-[#1F1622]">{t.trust.title}</h1>
        <p className="text-sm sm:text-base text-[#6B5B6E]">{t.trust.subtitle}</p>
      </div>

      {/* Verification Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="card-elevated rounded-2xl p-6 space-y-2">
          <ScanFace className="w-6 h-6 text-[#FF4D8D]" />
          <h2 className="font-bold text-lg text-[#1F1622]">{t.trust.items[0].title}</h2>
          <p className="text-sm text-[#5C4B5E] leading-relaxed">{t.trust.items[0].desc}</p>
        </div>
        <div className="card-elevated rounded-2xl p-6 space-y-2">
          <BadgeCheck className="w-6 h-6 text-emerald-600" />
          <h2 className="font-bold text-lg text-[#1F1622]">{t.trust.items[1].title}</h2>
          <p className="text-sm text-[#5C4B5E] leading-relaxed">{t.trust.items[1].desc}</p>
        </div>
        <div className="card-elevated rounded-2xl p-6 space-y-2">
          <PhoneCall className="w-6 h-6 text-[#FF4D8D]" />
          <h2 className="font-bold text-lg text-[#1F1622]">{t.trust.items[2].title}</h2>
          <p className="text-sm text-[#5C4B5E] leading-relaxed">{t.trust.items[2].desc}</p>
        </div>
        <div id="privacy" className="card-elevated rounded-2xl p-6 space-y-2">
          <Lock className="w-6 h-6 text-amber-600" />
          <h2 className="font-bold text-lg text-[#1F1622]">{t.trust.items[3].title}</h2>
          <p className="text-sm text-[#5C4B5E] leading-relaxed">{t.trust.items[3].desc}</p>
        </div>
      </div>

      {/* FAQ Section */}
      <section id="faq" className="space-y-4">
        <h2 className="text-2xl font-bold text-[#1F1622] flex items-center gap-2">
          <HelpCircle className="w-6 h-6 text-[#FF4D8D]" />
          {t.faqSection.title}
        </h2>
        <div className="space-y-3">
          {settings.faqs.map((item, idx) => (
            <div key={idx} className="card-elevated rounded-2xl p-5 space-y-1.5">
              <h3 className="font-bold text-sm sm:text-base text-[#1F1622]">
                {lang === "bn" ? item.q_bn : item.q_en}
              </h3>
              <p className="text-sm text-[#5C4B5E] leading-relaxed">
                {lang === "bn" ? item.a_bn : item.a_en}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="rounded-3xl bg-[#1F1622] text-white p-7 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-lg">
            {lang === "bn" ? "সাহায্য বা রিপোর্ট করতে চান?" : "Need Family Support or Verification Help?"}
          </h3>
          <p className="text-xs sm:text-sm text-pink-100/75 mt-1 break-words">
            {officeAddress} · {settings.helpline} · {settings.support_email}
          </p>
        </div>
        <Link
          href="/register"
          className="px-6 py-3 rounded-xl text-sm font-bold text-white brand-gradient shrink-0"
        >
          {t.nav.getStarted}
        </Link>
      </div>
    </div>
  );
}
