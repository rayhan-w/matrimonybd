"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Globe,
  Lock,
  Sparkles,
  Upload,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import {
  BD_DIVISIONS,
  BD_THANAS,
  EDUCATION_LEVELS,
  getDistrictsForDivision,
  getThanasForDistrict,
  MARITAL_STATUSES,
  RELIGIONS,
  type CountryRecord,
  type PartnerRecord,
} from "@/lib/types";

export default function RegisterPage() {
  const { lang, refreshSession } = useApp();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [countries, setCountries] = useState<CountryRecord[]>([]);
  const [matchedPartner, setMatchedPartner] = useState<PartnerRecord | null>(null);
  const [matchingPartner, setMatchingPartner] = useState(false);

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

  const [form, setForm] = useState({
    managed_by: "Self",
    full_name: "",
    gender: "Groom",
    date_of_birth: "1997-06-15",
    email: "",
    phone: "+88017",
    password: "",

    marital_status: "Never Married",
    height: "5' 8\"",
    religion: "Islam",
    sect_caste: "Sunni",
    mother_tongue: "Bengali",
    country: "Bangladesh",
    division: "Dhaka",
    district: "Dhaka",
    thana: "Dhanmondi",
    current_city: "Dhanmondi, Dhaka",
    hometown: "Dhaka",

    education_level: "Bachelor's / Honors",
    education_detail: "",
    profession: "",
    company_org: "",
    monthly_income: "",
    family_type: "Nuclear Family",
    father_occupation: "",
    mother_occupation: "",
    siblings: "",
    about_me: "",

    partner_age_min: 21,
    partner_age_max: 30,
    partner_districts: "Dhaka, Chattogram, Sylhet",
    partner_expectations: "",
    photo_privacy: "public",
    photo_url: "",
    nid_number: "",
    nid_image_url: "",
  });

  const update = (key: string, val: string | number) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const selectedCountry =
    countries.find((c) => c.name_en === form.country) || countries[0] || null;

  const availableDivisions =
    form.country === "Bangladesh"
      ? [...BD_DIVISIONS]
      : selectedCountry && selectedCountry.divisions.length > 0
        ? selectedCountry.divisions
        : [];

  const availableDistricts =
    form.country === "Bangladesh"
      ? getDistrictsForDivision(form.division)
      : selectedCountry && selectedCountry.districts.length > 0
        ? selectedCountry.districts
        : [];

  const availableThanas =
    form.country === "Bangladesh" ? getThanasForDistrict(form.district) : [];

  const handleDivisionChange = (nextDiv: string) => {
    const distList =
      form.country === "Bangladesh"
        ? getDistrictsForDivision(nextDiv)
        : selectedCountry?.districts || [];
    const nextDist = distList[0] || "";
    const nextThana =
      form.country === "Bangladesh" && nextDist
        ? getThanasForDistrict(nextDist)[0] || ""
        : "";

    setMatchingPartner(true);
    setMatchedPartner(null);
    setForm((prev) => ({
      ...prev,
      division: nextDiv,
      district: nextDist,
      hometown: nextDist,
      thana: nextThana,
      current_city: nextThana
        ? `${nextThana}, ${nextDist}`
        : nextDist
          ? `${nextDist}, ${prev.country}`
          : prev.current_city,
    }));
  };

  const handleCountryChange = (nextCountryName: string) => {
    const found = countries.find((c) => c.name_en === nextCountryName);
    const nextDial = found?.dial_code || "+880";
    const nextDiv =
      nextCountryName === "Bangladesh"
        ? "Dhaka"
        : found && found.divisions.length > 0
          ? found.divisions[0]
          : "";
    const nextDist =
      nextCountryName === "Bangladesh"
        ? getDistrictsForDivision(nextDiv)[0] || "Dhaka"
        : found && found.districts.length > 0
          ? found.districts[0]
          : "";
    const nextThana =
      nextCountryName === "Bangladesh"
        ? getThanasForDistrict(nextDist)[0] || ""
        : "";

    setMatchingPartner(true);
    setMatchedPartner(null);
    setForm((prev) => ({
      ...prev,
      country: nextCountryName,
      phone: nextDial,
      division: nextDiv,
      district: nextDist,
      thana: nextThana,
      hometown: nextDist,
      current_city: nextDist ? `${nextDist}, ${nextCountryName}` : nextCountryName,
    }));
  };

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      country: form.country,
      division: form.division,
      district: form.district,
      thana: form.thana,
    });
    fetch(`/api/partners/match?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { partner: PartnerRecord | null } | null) => {
        if (!controller.signal.aborted && data) {
          setMatchedPartner(data.partner);
          setMatchingPartner(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setMatchingPartner(false);
      });
    return () => {
      controller.abort();
    };
  }, [form.country, form.division, form.district, form.thana]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError("Photo must be under 1.5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        update("photo_url", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNidUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setError(
        lang === "bn"
          ? "এনআইডি কার্ডের ছবি ১ MB এর কম হতে হবে।"
          : "NID card image must be under 1MB."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        update("nid_image_url", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not complete registration");
        setStep(1);
        return;
      }
      await refreshSession();
      router.push("/dashboard?welcome=1");
    } finally {
      setSubmitting(false);
    }
  };

  const stepTitles =
    lang === "bn"
      ? ["অ্যাকাউন্ট তথ্য", "ব্যক্তিগত ও ঠিকানা", "শিক্ষা ও পরিবার", "প্রত্যাশা ও ছবি"]
      : ["Account Details", "Personal & Location", "Education & Family", "Partner & Privacy"];

  return (
    <div className="hero-gradient py-10 sm:py-14 px-4">
      <div className="max-w-3xl mx-auto card-elevated rounded-3xl p-6 sm:p-9 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-pink-100 pb-5">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1F1622]">
              {lang === "bn" ? "ফ্রি বায়োডাটা রেজিস্ট্রেশন" : "Create Your Matrimonial Biodata"}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5B6E] mt-1">
              {lang === "bn"
                ? "২টি ফ্রি ইন্টারেস্ট ও ১টি কন্টাক্ট ক্রেডিট সহ শুরু করুন"
                : "Includes 2 complimentary Interests & 1 Contact unlock credit"}
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-pink-50 text-[#FF4D8D] self-start">
            Step {step} / 4
          </span>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-4 gap-2">
          {stepTitles.map((title, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            return (
              <button
                key={title}
                type="button"
                onClick={() => setStep(num)}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? "bg-pink-50 border-[#FF4D8D] text-[#1F1622]"
                    : done
                      ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                      : "bg-white border-pink-100 text-[#6B5B6E]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <span>0{num}</span>
                  )}
                  <span className="hidden sm:inline truncate">{title}</span>
                </div>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 rounded-2xl bg-pink-50/70 border border-pink-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label className="text-xs font-bold text-[#1F1622] flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#FF4D8D]" />
                    {lang === "bn"
                      ? "কোন দেশ থেকে রেজিস্ট্রেশন করছেন? (Country) *"
                      : "Select Country *"}
                  </label>
                  <p className="text-[11px] text-[#6B5B6E] mt-0.5">
                    {lang === "bn"
                      ? "দেশ সিলেক্ট করলে ওই দেশের ফোন কোড ও অঞ্চল স্বয়ংক্রিয়ভাবে সেট হবে।"
                      : "Automatically sets the country phone code and regional divisions/cities."}
                  </p>
                </div>
                <select
                  value={form.country}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="sm:w-64 rounded-xl border border-pink-300 px-3.5 py-2.5 text-sm font-semibold bg-white"
                >
                  {countries.length === 0 ? (
                    <option value="Bangladesh">Bangladesh (+880)</option>
                  ) : (
                    countries.map((c) => (
                      <option key={c.id} value={c.name_en}>
                        {lang === "bn" ? `${c.name_bn} (${c.dial_code})` : `${c.name_en} (${c.dial_code})`}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn" ? "বায়োডাটা তৈরি করছেন কে?" : "Profile Managed By"}
                </label>
                <select
                  value={form.managed_by}
                  onChange={(e) => update("managed_by", e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                >
                  <option value="Self">Self (নিজে)</option>
                  <option value="Parents">Parents (বাবা-মা)</option>
                  <option value="Guardian">Guardian (অভিভাবক)</option>
                  <option value="Sibling">Sibling (ভাই/বোন)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn" ? "লিঙ্গ (পাত্র / পাত্রী)" : "Profile Type"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Groom", "Bride"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => update("gender", g)}
                      className={`py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                        form.gender === g
                          ? "bg-[#FF4D8D] text-white border-[#FF4D8D]"
                          : "bg-white text-[#4A3B4D] border-pink-200"
                      }`}
                    >
                      {g === "Groom" ? "Groom (পাত্র)" : "Bride (পাত্রী)"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn" ? "পূর্ণ নাম *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => update("full_name", e.target.value)}
                  placeholder="e.g. Tariqul Islam / Tasnim Tabassum"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn" ? "জন্ম তারিখ" : "Date of Birth"}
                </label>
                <input
                  type="date"
                  required
                  value={form.date_of_birth}
                  onChange={(e) => update("date_of_birth", e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn"
                    ? `মোবাইল নম্বর (${selectedCountry?.dial_code || "+880"}) *`
                    : `Mobile Number (${selectedCountry?.dial_code || "+880"}) *`}
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  placeholder={selectedCountry?.phone_placeholder || "+88017XXXXXXXX"}
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
                <p className="text-[11px] text-[#6B5B6E] mt-1">
                  {lang === "bn"
                    ? "OTP লাগবে না — অ্যাডমিন / ডিভিশনাল পার্টনার কল করে নম্বর যাচাই করবেন।"
                    : "No OTP required — Admin/Partner will call to verify your number."}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn" ? "ইমেইল *" : "Email Address *"}
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn" ? "পাসওয়ার্ড (সর্বনিম্ন ৬ অক্ষর) *" : "Password (min 6 chars) *"}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Marital Status
                </label>
                <select
                  value={form.marital_status}
                  onChange={(e) => update("marital_status", e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                >
                  {MARITAL_STATUSES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Height
                </label>
                <input
                  type="text"
                  value={form.height}
                  onChange={(e) => update("height", e.target.value)}
                  placeholder={`5' 7"`}
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Religion
                </label>
                <select
                  value={form.religion}
                  onChange={(e) => update("religion", e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                >
                  {RELIGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Sect / Community
                </label>
                <input
                  type="text"
                  value={form.sect_caste}
                  onChange={(e) => update("sect_caste", e.target.value)}
                  placeholder="Sunni / Brahmin / Catholic..."
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {lang === "bn" ? "দেশ (Country)" : "Country"}
                </label>
                <select
                  value={form.country}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                >
                  {countries.length === 0 ? (
                    <option value="Bangladesh">Bangladesh</option>
                  ) : (
                    countries.map((c) => (
                      <option key={c.id} value={c.name_en}>
                        {lang === "bn" ? `${c.name_bn} (${c.name_en})` : c.name_en}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {form.country === "Bangladesh"
                    ? lang === "bn"
                      ? "বিভাগ (Division)"
                      : "Division"
                    : lang === "bn"
                      ? "স্টেট / প্রদেশ (State / Region)"
                      : "State / Region"}
                </label>
                {availableDivisions.length > 0 ? (
                  <select
                    value={form.division}
                    onChange={(e) => handleDivisionChange(e.target.value)}
                    className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                  >
                    {availableDivisions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.division}
                    onChange={(e) => update("division", e.target.value)}
                    placeholder="Enter State / Region"
                    className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {form.country === "Bangladesh"
                    ? lang === "bn"
                      ? "জেলা (District)"
                      : "Home District"
                    : lang === "bn"
                      ? "শহর / জেলা (City / District)"
                      : "City / District"}
                </label>
                {availableDistricts.length > 0 ? (
                  <select
                    value={form.district}
                    onChange={(e) => {
                      const nextDist = e.target.value;
                      const nextThana =
                        form.country === "Bangladesh" && BD_THANAS[nextDist]?.[0]
                          ? BD_THANAS[nextDist][0]
                          : "";
                      setMatchingPartner(true);
                      setMatchedPartner(null);
                      setForm((prev) => ({
                        ...prev,
                        district: nextDist,
                        hometown: nextDist,
                        thana: nextThana,
                      }));
                    }}
                    className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                  >
                    {availableDistricts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.district}
                    onChange={(e) => {
                      update("district", e.target.value);
                      update("hometown", e.target.value);
                    }}
                    placeholder="Enter City / District"
                    className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  {form.country === "Bangladesh"
                    ? lang === "bn"
                      ? "থানা / উপজেলা (Thana / Upazila)"
                      : "Thana / Upazila"
                    : lang === "bn"
                      ? "এলাকা / পোস্টাল এরিয়া (Area / Locality)"
                      : "Area / Locality"}
                </label>
                {availableThanas.length > 0 ? (
                  <select
                    value={form.thana}
                    onChange={(e) => update("thana", e.target.value)}
                    className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                  >
                    <option value="">Select Thana...</option>
                    {availableThanas.map((th) => (
                      <option key={th} value={th}>
                        {th}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.thana}
                    onChange={(e) => update("thana", e.target.value)}
                    placeholder="e.g. Salt Lake / Downtown"
                    className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                  />
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Current City / Area
                </label>
                <input
                  type="text"
                  value={form.current_city}
                  onChange={(e) => update("current_city", e.target.value)}
                  placeholder="e.g. Banani, Dhaka"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              {(matchedPartner || matchingPartner) && (
                <div className="sm:col-span-2 rounded-2xl bg-indigo-50 border border-indigo-200 p-3.5 flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    {matchingPartner || !matchedPartner ? (
                      <p className="font-semibold text-indigo-800">
                        {lang === "bn"
                          ? `${form.division || form.country} এর পার্টনার খোঁজা হচ্ছে...`
                          : `Assigning partner for ${form.division || form.country}...`}
                      </p>
                    ) : (
                      <>
                        <p className="font-bold text-indigo-950">
                          {lang === "bn"
                            ? `অটো ক্যাপশন (${form.division || form.country}): ${matchedPartner.name}`
                            : `Auto-Assigned (${form.division || form.country}): ${matchedPartner.name}`}
                        </p>
                        <p className="text-indigo-700 mt-0.5">
                          {matchedPartner.partner_type} ({matchedPartner.partner_code}) ·{" "}
                          {matchedPartner.country} · {matchedPartner.phone}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Highest Education Level
                </label>
                <select
                  value={form.education_level}
                  onChange={(e) => update("education_level", e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2.5 text-sm bg-white"
                >
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>
                      {ed}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Degree & University
                </label>
                <input
                  type="text"
                  value={form.education_detail}
                  onChange={(e) => update("education_detail", e.target.value)}
                  placeholder="e.g. B.Sc. in EEE, BUET"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Profession
                </label>
                <input
                  type="text"
                  value={form.profession}
                  onChange={(e) => update("profession", e.target.value)}
                  placeholder="e.g. Software Engineer / Doctor"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Organization / Workplace
                </label>
                <input
                  type="text"
                  value={form.company_org}
                  onChange={(e) => update("company_org", e.target.value)}
                  placeholder="Company / Hospital / Ministry"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Father&apos;s Occupation
                </label>
                <input
                  type="text"
                  value={form.father_occupation}
                  onChange={(e) => update("father_occupation", e.target.value)}
                  placeholder="e.g. Businessman / Retired Govt Officer"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Mother&apos;s Occupation
                </label>
                <input
                  type="text"
                  value={form.mother_occupation}
                  onChange={(e) => update("mother_occupation", e.target.value)}
                  placeholder="e.g. Homemaker / Teacher"
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  About Yourself & Family
                </label>
                <textarea
                  rows={3}
                  value={form.about_me}
                  onChange={(e) => update("about_me", e.target.value)}
                  placeholder="Share values, lifestyle, and family background..."
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    Preferred Partner Age Min
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={60}
                    value={form.partner_age_min}
                    onChange={(e) => update("partner_age_min", Number(e.target.value))}
                    className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    Preferred Partner Age Max
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={65}
                    value={form.partner_age_max}
                    onChange={(e) => update("partner_age_max", Number(e.target.value))}
                    className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Preferred Districts
                </label>
                <input
                  type="text"
                  value={form.partner_districts}
                  onChange={(e) => update("partner_districts", e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Partner Expectations
                </label>
                <textarea
                  rows={3}
                  value={form.partner_expectations}
                  onChange={(e) => update("partner_expectations", e.target.value)}
                  placeholder="Describe qualities you value in a life partner..."
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-pink-100">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    Profile Photo (Optional)
                  </label>
                  <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-pink-300 bg-pink-50/40 px-4 py-3 text-xs font-semibold text-[#FF4D8D] cursor-pointer hover:bg-pink-50">
                    <Upload className="w-4 h-4" />
                    {form.photo_url ? "Photo Selected (Change)" : "Upload JPG / PNG"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                    Photo Privacy Setting
                  </label>
                  <select
                    value={form.photo_privacy}
                    onChange={(e) => update("photo_privacy", e.target.value)}
                    className="w-full rounded-xl border border-pink-200 px-3 py-3 text-sm bg-white"
                  >
                    <option value="public">Public (Visible to all members)</option>
                    <option value="protected">
                      Protected (Blur until Interest accepted / unlocked)
                    </option>
                  </select>
                  <p className="text-[11px] text-[#6B5B6E] mt-1 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-[#FF4D8D]" />
                    Phone & email are always private until unlocked.
                  </p>
                </div>
              </div>

              {/* Optional NID Card Photo Upload */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  {lang === "bn"
                    ? "এনআইডি কার্ড যাচাই (ঐচ্ছিক — ড্যাশবোর্ড থেকেও দেয়া যাবে)"
                    : "NID Card Verification (Optional — can also upload later in Dashboard)"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C4B5E] mb-1">
                      {lang === "bn" ? "NID নম্বর" : "NID Number"}
                    </label>
                    <input
                      type="text"
                      value={form.nid_number}
                      onChange={(e) => update("nid_number", e.target.value)}
                      placeholder="10 / 13 / 17 digit NID"
                      className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#5C4B5E] mb-1">
                      {lang === "bn" ? "NID কার্ডের ছবি আপলোড" : "Upload NID Card Picture"}
                    </label>
                    <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 cursor-pointer hover:bg-emerald-50">
                      <Upload className="w-4 h-4" />
                      {form.nid_image_url
                        ? lang === "bn"
                          ? "NID ছবি যুক্ত হয়েছে (পরিবর্তন)"
                          : "NID Card Attached (Change)"
                        : lang === "bn"
                          ? "NID কার্ড ছবি দিন"
                          : "Upload NID Pic"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleNidUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <p className="text-[11px] text-emerald-800/80">
                  {lang === "bn"
                    ? "আপনার NID কার্ডের ছবি ও মোবাইল নম্বর অ্যাডমিন প্যানেলে যাবে—যাচাই করে অ্যাপ্রুভ করা হবে। আলাদা ফেস ভেরিফিকেশন লাগবে না।"
                    : "Your NID card image and phone number go to Admin review for approval. Separate face verification is not required."}
                </p>
              </div>
            </div>
          )}

          {/* Step Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-pink-100">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-pink-200 text-sm font-semibold text-[#1F1622] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <Link href="/auth" className="text-xs font-semibold text-[#6B5B6E] hover:text-[#FF4D8D]">
                Already have an account? Sign In
              </Link>
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white brand-gradient cursor-pointer"
              >
                Next Step
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white brand-gradient brand-gradient-hover shadow-md shadow-pink-500/20 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {submitting
                  ? lang === "bn"
                    ? "তৈরি হচ্ছে..."
                    : "Creating Biodata..."
                  : lang === "bn"
                    ? "বায়োডাটা প্রকাশ করুন"
                    : "Publish Biodata"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
