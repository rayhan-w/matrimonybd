"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ProfileCard } from "@/components/ProfileCard";
import {
  BD_DISTRICTS,
  BD_DIVISIONS,
  EDUCATION_LEVELS,
  MARITAL_STATUSES,
  RELIGIONS,
  type CountryRecord,
  type ProfileRecord,
} from "@/lib/types";

function BrowseProfilesContent() {
  const { t, lang } = useApp();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [gender, setGender] = useState(searchParams.get("gender") || "Any");
  const [religion, setReligion] = useState(searchParams.get("religion") || "Any");
  const [country, setCountry] = useState(searchParams.get("country") || "Any");
  const [division, setDivision] = useState(searchParams.get("division") || "Any");
  const [district, setDistrict] = useState(searchParams.get("district") || "Any");
  const [maritalStatus, setMaritalStatus] = useState(
    searchParams.get("maritalStatus") || "Any"
  );
  const [education, setEducation] = useState(searchParams.get("education") || "Any");
  const [ageMin, setAgeMin] = useState(searchParams.get("ageMin") || "");
  const [ageMax, setAgeMax] = useState(searchParams.get("ageMax") || "");
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [verifiedOnly, setVerifiedOnly] = useState(
    searchParams.get("verifiedOnly") === "true"
  );
  const [nidOnly, setNidOnly] = useState(searchParams.get("nidOnly") === "true");
  const [faceOnly, setFaceOnly] = useState(searchParams.get("faceOnly") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") || "active");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [countries, setCountries] = useState<CountryRecord[]>([]);
  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/countries")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { countries: CountryRecord[] } | null) => {
        if (active && data?.countries) setCountries(data.countries);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (gender !== "Any") params.set("gender", gender);
    if (religion !== "Any") params.set("religion", religion);
    if (country !== "Any") params.set("country", country);
    if (division !== "Any") params.set("division", division);
    if (district !== "Any") params.set("district", district);
    if (maritalStatus !== "Any") params.set("maritalStatus", maritalStatus);
    if (education !== "Any") params.set("education", education);
    if (ageMin) params.set("ageMin", ageMin);
    if (ageMax) params.set("ageMax", ageMax);
    if (q.trim()) params.set("q", q.trim());
    if (verifiedOnly) params.set("verifiedOnly", "true");
    if (nidOnly) params.set("nidOnly", "true");
    if (faceOnly) params.set("faceOnly", "true");
    if (sort) params.set("sort", sort);

    fetch(`/api/profiles?${params.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { profiles: ProfileRecord[] } | null) => {
        if (active && data) {
          setProfiles(data.profiles);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    gender,
    religion,
    country,
    division,
    district,
    maritalStatus,
    education,
    ageMin,
    ageMax,
    q,
    verifiedOnly,
    nidOnly,
    faceOnly,
    sort,
  ]);

  const resetFilters = () => {
    setGender("Any");
    setReligion("Any");
    setCountry("Any");
    setDivision("Any");
    setDistrict("Any");
    setMaritalStatus("Any");
    setEducation("Any");
    setAgeMin("");
    setAgeMax("");
    setQ("");
    setVerifiedOnly(false);
    setNidOnly(false);
    setFaceOnly(false);
    setSort("active");
    router.replace("/profiles");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1F1622]">{t.browse.title}</h1>
          <p className="text-sm sm:text-base text-[#6B5B6E] mt-1">{t.browse.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen((p) => !p)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-pink-200 text-sm font-semibold text-[#1F1622]"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#FF4D8D]" />
            {t.browse.filters}
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label={t.browse.sortBy}
            className="rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1F1622] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
          >
            <option value="active">{t.browse.sortActive}</option>
            <option value="newest">{t.browse.sortNewest}</option>
            <option value="age_asc">{t.browse.sortAgeAsc}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 card-elevated rounded-2xl p-5 space-y-4 ${
            mobileFilterOpen ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-pink-100">
            <span className="font-bold text-sm text-[#1F1622] flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#FF4D8D]" />
              {t.browse.filters}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF4D8D] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.browse.reset}
            </button>
          </div>

          {/* Keyword */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {t.browse.profession}
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B5B6E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.browse.professionPlaceholder}
                className="w-full rounded-xl border border-pink-200 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
              />
            </div>
          </div>

          {/* Looking For */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1.5">
              {t.quickSearch.lookingFor}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {["Any", "Bride", "Groom"].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    gender === g
                      ? "bg-[#FF4D8D] text-white border-[#FF4D8D]"
                      : "bg-pink-50/40 text-[#4A3B4D] border-pink-200"
                  }`}
                >
                  {g === "Any"
                    ? t.quickSearch.any
                    : g === "Bride"
                      ? lang === "bn"
                        ? "পাত্রী"
                        : "Bride"
                      : lang === "bn"
                        ? "পাত্র"
                        : "Groom"}
                </button>
              ))}
            </div>
          </div>

          {/* Age Min/Max */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                {t.quickSearch.ageFrom}
              </label>
              <input
                type="number"
                min={18}
                max={65}
                value={ageMin}
                onChange={(e) => setAgeMin(e.target.value)}
                placeholder="18"
                className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                {t.quickSearch.ageTo}
              </label>
              <input
                type="number"
                min={18}
                max={70}
                value={ageMax}
                onChange={(e) => setAgeMax(e.target.value)}
                placeholder="45"
                className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Religion */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {t.quickSearch.religion}
            </label>
            <select
              value={religion}
              onChange={(e) => setReligion(e.target.value)}
              className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
            >
              <option value="Any">{t.quickSearch.any}</option>
              {RELIGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Country */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {lang === "bn" ? "দেশ" : "Country"}
            </label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
            >
              <option value="Any">{t.quickSearch.any}</option>
              {countries.map((c) => (
                <option key={c.id} value={c.name_en}>
                  {lang === "bn" ? c.name_bn : c.name_en}
                </option>
              ))}
            </select>
          </div>

          {/* Division */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {t.browse.division}
            </label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
            >
              <option value="Any">{t.quickSearch.any}</option>
              {BD_DIVISIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* District */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {t.quickSearch.district}
            </label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
            >
              <option value="Any">{t.quickSearch.any}</option>
              {BD_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Marital Status */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {t.quickSearch.maritalStatus}
            </label>
            <select
              value={maritalStatus}
              onChange={(e) => setMaritalStatus(e.target.value)}
              className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
            >
              <option value="Any">{t.quickSearch.any}</option>
              {MARITAL_STATUSES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Education */}
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {t.browse.education}
            </label>
            <select
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className="w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm"
            >
              <option value="Any">{t.quickSearch.any}</option>
              {EDUCATION_LEVELS.map((ed) => (
                <option key={ed} value={ed}>
                  {ed}
                </option>
              ))}
            </select>
          </div>

          {/* Verification Checkboxes */}
          <div className="pt-2 border-t border-pink-100 space-y-2">
            <p className="text-xs font-semibold text-[#1F1622] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              {lang === "bn" ? "ভেরিফিকেশন ফিল্টার" : "Verification Filters"}
            </p>
            <label className="flex items-center gap-2 text-xs text-[#4A3B4D] cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="accent-[#FF4D8D] rounded"
              />
              {t.browse.verifiedOnly}
            </label>
            <label className="flex items-center gap-2 text-xs text-[#4A3B4D] cursor-pointer">
              <input
                type="checkbox"
                checked={nidOnly}
                onChange={(e) => setNidOnly(e.target.checked)}
                className="accent-[#FF4D8D] rounded"
              />
              {t.browse.nidVerified}
            </label>
            <label className="flex items-center gap-2 text-xs text-[#4A3B4D] cursor-pointer">
              <input
                type="checkbox"
                checked={faceOnly}
                onChange={(e) => setFaceOnly(e.target.checked)}
                className="accent-[#FF4D8D] rounded"
              />
              {t.browse.faceVerified}
            </label>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-pink-100 rounded-xl px-4 py-2.5 text-sm">
            <span className="font-semibold text-[#1F1622]">
              {profiles.length} {t.browse.resultsFound}
            </span>
            {gender !== "Any" && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-pink-50 text-[#FF4D8D] font-semibold">
                {gender}
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-2xl bg-pink-50/70 animate-pulse border border-pink-100"
                />
              ))}
            </div>
          ) : profiles.length === 0 ? (
            <div className="card-elevated rounded-2xl p-12 text-center space-y-3">
              <p className="text-base font-semibold text-[#1F1622]">{t.browse.noResults}</p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient cursor-pointer"
              >
                {t.browse.reset}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {profiles.map((profile) => (
                <ProfileCard key={profile.id} profile={profile} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProfilesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
          Loading verified profiles...
        </div>
      }
    >
      <BrowseProfilesContent />
    </Suspense>
  );
}
