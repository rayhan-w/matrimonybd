"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  HeartHandshake,
  Lock,
  PhoneCall,
  ScanFace,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ProfileCard } from "@/components/ProfileCard";
import {
  BD_DISTRICTS,
  MARITAL_STATUSES,
  RELIGIONS,
  type PackageRecord,
  type ProfileRecord,
} from "@/lib/types";

export default function HomePage() {
  const { t, lang, settings } = useApp();
  const router = useRouter();

  const [featuredProfiles, setFeaturedProfiles] = useState<ProfileRecord[]>([]);
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Quick search form state
  const [gender, setGender] = useState<"Bride" | "Groom">("Bride");
  const [ageMin, setAgeMin] = useState("20");
  const [ageMax, setAgeMax] = useState("30");
  const [religion, setReligion] = useState("Any");
  const [district, setDistrict] = useState("Any");
  const [maritalStatus, setMaritalStatus] = useState("Any");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [pRes, pkgRes] = await Promise.all([
          fetch("/api/profiles?featured=true"),
          fetch("/api/packages"),
        ]);
        if (!active) return;
        if (pRes.ok) {
          const pData = (await pRes.json()) as { profiles: ProfileRecord[] };
          setFeaturedProfiles(pData.profiles.slice(0, 6));
        }
        if (pkgRes.ok) {
          const pkgData = (await pkgRes.json()) as { packages: PackageRecord[] };
          setPackages(pkgData.packages);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("gender", gender);
    if (ageMin) params.set("ageMin", ageMin);
    if (ageMax) params.set("ageMax", ageMax);
    if (religion !== "Any") params.set("religion", religion);
    if (district !== "Any") params.set("district", district);
    if (maritalStatus !== "Any") params.set("maritalStatus", maritalStatus);
    router.push(`/profiles?${params.toString()}`);
  };

  const trustIcons = [ScanFace, BadgeCheck, PhoneCall, Lock];

  return (
    <div className="w-full">
      {/* HERO SECTION */}
      <section className="hero-gradient border-b border-pink-100/80 py-12 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-pink-200 text-xs font-semibold text-[#FF4D8D] shadow-sm">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{lang === "bn" ? settings.hero_badge_bn : settings.hero_badge_en}</span>
            </div>

            <h1 className="heading-hero font-extrabold tracking-tight text-[#1F1622]">
              {lang === "bn" ? settings.hero_title_prefix_bn : settings.hero_title_prefix_en}{" "}
              <span className="text-[#FF4D8D]">
                {lang === "bn"
                  ? settings.hero_title_highlight_bn
                  : settings.hero_title_highlight_en}
              </span>{" "}
              {lang === "bn" ? settings.hero_title_suffix_bn : settings.hero_title_suffix_en}
            </h1>

            <p className="text-sm sm:text-lg text-[#5C4B5E] max-w-2xl leading-relaxed">
              {lang === "bn" ? settings.hero_subtitle_bn : settings.hero_subtitle_en}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 rounded-2xl text-sm sm:text-base font-semibold text-white brand-gradient brand-gradient-hover shadow-lg shadow-pink-500/25 transition-all"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                {lang === "bn" ? settings.hero_cta_create_bn : settings.hero_cta_create_en}
              </Link>
              <Link
                href="/profiles"
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 rounded-2xl text-sm sm:text-base font-semibold bg-white border border-pink-200 text-[#1F1622] hover:border-[#FF4D8D] hover:text-[#FF4D8D] transition-all shadow-sm"
              >
                {lang === "bn" ? settings.hero_cta_browse_bn : settings.hero_cta_browse_en}
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            {/* Trust Stat Chips */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-3 max-w-xl">
              <div className="bg-white/80 backdrop-blur-sm border border-pink-100 rounded-2xl p-3">
                <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-sm sm:text-base">
                  <BadgeCheck className="w-4 h-4 shrink-0" />
                  <span>{settings.stat_1_title}</span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#6B5B6E] mt-0.5">
                  {lang === "bn" ? settings.stat_1_sub_bn : settings.stat_1_sub_en}
                </p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm border border-pink-100 rounded-2xl p-3">
                <div className="flex items-center gap-1.5 text-[#FF4D8D] font-bold text-sm sm:text-base">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>{settings.stat_2_title}</span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#6B5B6E] mt-0.5">
                  {lang === "bn" ? settings.stat_2_sub_bn : settings.stat_2_sub_en}
                </p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm border border-pink-100 rounded-2xl p-3">
                <div className="flex items-center gap-1.5 text-amber-600 font-bold text-sm sm:text-base">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>{settings.stat_3_title}</span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#6B5B6E] mt-0.5">
                  {lang === "bn" ? settings.stat_3_sub_bn : settings.stat_3_sub_en}
                </p>
              </div>
            </div>
          </div>

          {/* Right Quick Partner Search Card */}
          <div className="lg:col-span-5 min-w-0">
            <form
              onSubmit={handleQuickSearch}
              className="card-elevated rounded-3xl p-5 sm:p-7 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#1F1622] flex items-center gap-2">
                  <Search className="w-5 h-5 text-[#FF4D8D] shrink-0" />
                  {t.quickSearch.title}
                </h2>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-pink-50 text-[#FF4D8D]">
                  {lang === "bn" ? "তাৎক্ষণিক ম্যাচ" : "Instant Match"}
                </span>
              </div>

              {/* Looking for toggle */}
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1.5">
                  {t.quickSearch.lookingFor}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Bride", "Groom"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`py-2.5 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                        gender === g
                          ? "bg-[#FF4D8D] text-white border-[#FF4D8D] shadow-sm"
                          : "bg-pink-50/40 text-[#4A3B4D] border-pink-200 hover:border-[#FF4D8D]"
                      }`}
                    >
                      {g === "Bride" ? t.quickSearch.bride : t.quickSearch.groom}
                    </button>
                  ))}
                </div>
              </div>

              {/* Age Range */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    {t.quickSearch.ageFrom}
                  </label>
                  <select
                    value={ageMin}
                    onChange={(e) => setAgeMin(e.target.value)}
                    className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm text-[#1F1622] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                  >
                    {Array.from({ length: 28 }, (_, i) => 18 + i).map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    {t.quickSearch.ageTo}
                  </label>
                  <select
                    value={ageMax}
                    onChange={(e) => setAgeMax(e.target.value)}
                    className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm text-[#1F1622] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                  >
                    {Array.from({ length: 33 }, (_, i) => 20 + i).map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Religion & District */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    {t.quickSearch.religion}
                  </label>
                  <select
                    value={religion}
                    onChange={(e) => setReligion(e.target.value)}
                    className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm text-[#1F1622] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                  >
                    <option value="Any">{t.quickSearch.any}</option>
                    {RELIGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    {t.quickSearch.district}
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm text-[#1F1622] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                  >
                    <option value="Any">{t.quickSearch.any}</option>
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Marital Status */}
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {t.quickSearch.maritalStatus}
                </label>
                <select
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                  className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2.5 text-sm text-[#1F1622] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                >
                  <option value="Any">{t.quickSearch.any}</option>
                  {MARITAL_STATUSES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl text-sm font-bold text-white brand-gradient brand-gradient-hover shadow-lg shadow-pink-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Search className="w-4 h-4" />
                {t.quickSearch.searchBtn}
              </button>

              <p className="text-[11px] text-center text-[#6B5B6E]">
                {lang === "bn"
                  ? "ডেমো অ্যাকাউন্ট দিয়ে লগইন করে সরাসরি ইন্টারেস্ট ও চ্যাট পরীক্ষা করতে পারেন।"
                  : "Want to test immediately? Use 1-click Demo Login on the Sign In page."}
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* TRUST & VERIFICATION STRIP */}
      <section className="py-14 bg-white border-b border-pink-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1622]">{t.trust.title}</h2>
            <p className="text-sm sm:text-base text-[#6B5B6E] mt-2">{t.trust.subtitle}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.trust.items.map((item, idx) => {
              const Icon = trustIcons[idx];
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-pink-100 bg-[#FFFBFD] p-5 hover:border-pink-300 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-pink-100 text-[#FF4D8D] flex items-center justify-center mb-3.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-[#1F1622]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-[#6B5B6E] mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED VERIFIED PROFILES */}
      <section className="py-16 bg-[#FFFBFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1622]">
                {t.featured.title}
              </h2>
              <p className="text-sm sm:text-base text-[#6B5B6E] mt-1">{t.featured.subtitle}</p>
            </div>
            <Link
              href="/profiles"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF4D8D] hover:underline"
            >
              {t.featured.viewAll}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-2xl bg-pink-50/70 animate-pulse border border-pink-100"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProfiles.map((profile) => (
                <ProfileCard key={profile.id} profile={profile} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-16 bg-white border-y border-pink-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1622]">
              {t.howItWorks.title}
            </h2>
            <p className="text-sm sm:text-base text-[#6B5B6E] mt-2">{t.howItWorks.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[UserCheck, ShieldCheck, HeartHandshake, PhoneCall].map((Icon, idx) => {
              const step = t.howItWorks.steps[idx];
              return (
                <div
                  key={step.title}
                  className="relative rounded-2xl border border-pink-100 bg-[#FFFBFD] p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-2xl brand-gradient text-white flex items-center justify-center shadow-sm">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-2xl font-extrabold text-pink-200">0{idx + 1}</span>
                  </div>
                  <h3 className="font-bold text-base text-[#1F1622]">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-[#6B5B6E] mt-1.5 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MEMBERSHIP PACKAGES PREVIEW */}
      <section className="py-16 bg-[#FFFBFD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1622]">
                {t.packagesSection.title}
              </h2>
              <p className="text-sm sm:text-base text-[#6B5B6E] mt-1">
                {t.packagesSection.subtitle}
              </p>
            </div>
            <Link
              href="/packages"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF4D8D] hover:underline"
            >
              {t.packagesSection.viewAll}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className={`rounded-2xl p-5 flex flex-col justify-between transition-all ${
                  pkg.is_popular
                    ? "bg-[#1F1622] text-white shadow-xl ring-2 ring-[#FF4D8D]"
                    : "card-elevated text-[#1F1622]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        pkg.is_popular
                          ? "bg-[#FF4D8D] text-white"
                          : "bg-pink-50 text-[#FF4D8D]"
                      }`}
                    >
                      {lang === "bn" ? pkg.badge_bn : pkg.badge_en}
                    </span>
                  </div>
                  <h3 className="font-bold text-base">
                    {lang === "bn" ? pkg.name_bn : pkg.name_en}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold">৳{pkg.price_bdt}</span>
                    <span
                      className={`text-xs ${
                        pkg.is_popular ? "text-pink-200" : "text-[#6B5B6E]"
                      }`}
                    >
                      / {pkg.duration_days} {t.packagesSection.days}
                    </span>
                  </div>

                  <div
                    className={`mt-4 pt-3 border-t space-y-2 text-xs ${
                      pkg.is_popular ? "border-white/15" : "border-pink-100"
                    }`}
                  >
                    <p className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-[#FF4D8D] shrink-0" />
                      {pkg.interests_quota} {t.packagesSection.interests}
                    </p>
                    <p className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      {pkg.contacts_quota} {t.packagesSection.contacts}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/packages?select=${pkg.slug}`}
                  className={`mt-5 block text-center py-2.5 rounded-xl text-xs font-bold transition-all ${
                    pkg.is_popular
                      ? "bg-[#FF4D8D] hover:bg-[#E63977] text-white"
                      : "bg-pink-50 hover:bg-[#FF4D8D] text-[#FF4D8D] hover:text-white"
                  }`}
                >
                  {t.packagesSection.choosePlan}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="py-16 bg-white border-t border-pink-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1622]">
              {t.faqSection.title}
            </h2>
            <p className="text-sm sm:text-base text-[#6B5B6E] mt-1.5">
              {t.faqSection.subtitle}
            </p>
          </div>

          <div className="space-y-3">
            {settings.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              const qText = lang === "bn" ? faq.q_bn : faq.q_en;
              const aText = lang === "bn" ? faq.a_bn : faq.a_en;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-pink-100 bg-[#FFFBFD] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="font-semibold text-sm sm:text-base text-[#1F1622]">
                      {qText}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#FF4D8D] shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#5C4B5E] leading-relaxed border-t border-pink-100/70 pt-3">
                      {aText}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
