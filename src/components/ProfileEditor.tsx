"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Save, Trash2, Upload } from "lucide-react";
import {
  BD_DIVISIONS,
  BD_THANAS,
  EDUCATION_LEVELS,
  getDistrictsForDivision,
  getThanasForDistrict,
  MARITAL_STATUSES,
  RELIGIONS,
  type CountryRecord,
  type Language,
  type ProfileRecord,
} from "@/lib/types";
import { ProfileAvatar } from "@/components/ProfileAvatar";

interface ProfileEditorProps {
  profile: ProfileRecord;
  lang: Language;
  onSaved: () => Promise<void>;
  onCancel?: () => void;
}

export function ProfileEditor({ profile, lang, onSaved, onCancel }: ProfileEditorProps) {
  const [countries, setCountries] = useState<CountryRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: profile.full_name,
    managed_by: profile.managed_by,
    date_of_birth: profile.date_of_birth,
    marital_status: profile.marital_status,
    height: profile.height,
    religion: profile.religion,
    sect_caste: profile.sect_caste,
    mother_tongue: profile.mother_tongue,
    country: profile.country || "Bangladesh",
    division: profile.division,
    district: profile.district,
    thana: profile.thana,
    current_city: profile.current_city,
    hometown: profile.hometown,
    education_level: profile.education_level,
    education_detail: profile.education_detail,
    profession: profile.profession,
    company_org: profile.company_org,
    monthly_income: profile.monthly_income,
    family_type: profile.family_type,
    father_occupation: profile.father_occupation,
    mother_occupation: profile.mother_occupation,
    siblings: profile.siblings,
    about_me: profile.about_me,
    partner_expectations: profile.partner_expectations,
    partner_age_min: profile.partner_age_min,
    partner_age_max: profile.partner_age_max,
    partner_districts: profile.partner_districts,
    photo_url: profile.photo_url || "",
    photo_privacy: profile.photo_privacy,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/countries")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { countries?: CountryRecord[] } | null) => {
        if (active && data?.countries) setCountries(data.countries);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const update = (key: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [key]: value }));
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

  const handleCountryChange = (nextCountry: string) => {
    const found = countries.find((c) => c.name_en === nextCountry);
    const nextDiv =
      nextCountry === "Bangladesh"
        ? "Dhaka"
        : found && found.divisions.length > 0
          ? found.divisions[0]
          : "";
    const nextDist =
      nextCountry === "Bangladesh"
        ? getDistrictsForDivision(nextDiv)[0] || "Dhaka"
        : found && found.districts.length > 0
          ? found.districts[0]
          : "";
    const nextThana =
      nextCountry === "Bangladesh" ? getThanasForDistrict(nextDist)[0] || "" : "";

    setForm((prev) => ({
      ...prev,
      country: nextCountry,
      division: nextDiv,
      district: nextDist,
      thana: nextThana,
      hometown: nextDist || prev.hometown,
      current_city: nextDist ? `${nextDist}, ${nextCountry}` : prev.current_city,
    }));
  };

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
    setForm((prev) => ({
      ...prev,
      division: nextDiv,
      district: nextDist,
      thana: nextThana,
      hometown: nextDist || prev.hometown,
    }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError(
        lang === "bn"
          ? "ছবির সাইজ ১.৫ MB এর কম হতে হবে।"
          : "Photo must be under 1.5MB."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setError(null);
        update("photo_url", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);
    if (!form.full_name.trim()) {
      setError(lang === "bn" ? "নাম দেওয়া আবশ্যক।" : "Full name is required.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profiles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          photo_url: form.photo_url || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not update profile.");
        return;
      }
      await onSaved();
      setSavedNotice(
        lang === "bn"
          ? "আপনার প্রোফাইল ও বায়োডাটা সফলভাবে আপডেট হয়েছে!"
          : "Your profile & biodata have been updated!"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card-elevated rounded-3xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#1F1622]">
            {lang === "bn" ? "প্রোফাইল ও বায়োডাটা এডিট করুন" : "Edit Full Profile & Biodata"}
          </h2>
          <p className="text-xs text-[#6B5B6E] mt-0.5">
            {lang === "bn"
              ? "জেলা বা ঠিকানা পরিবর্তন করলে সংশ্লিষ্ট জেলা পার্টনার স্বয়ংক্রিয়ভাবে আপডেট হবে।"
              : "Updating your location automatically matches you with your local District Partner."}
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-pink-200 text-xs font-bold text-[#4A3B4D] hover:bg-pink-50 cursor-pointer"
          >
            {lang === "bn" ? "বাতিল" : "Cancel"}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Photo & Privacy */}
      <div className="rounded-2xl bg-pink-50/40 border border-pink-100 p-4 flex flex-col sm:flex-row items-center gap-4">
        <div className="w-24 h-24 rounded-2xl overflow-hidden border border-pink-200 bg-white shrink-0">
          <ProfileAvatar
            gender={profile.gender}
            variant={profile.avatar_variant}
            photoUrl={form.photo_url || null}
            fullName={form.full_name}
            isProtected={false}
            canReveal
            className="w-full h-full"
          />
        </div>
        <div className="flex-1 space-y-2.5 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F1622] text-white text-xs font-bold cursor-pointer hover:opacity-90">
              <Upload className="w-3.5 h-3.5" />
              {lang === "bn" ? "প্রোফাইল ছবি পরিবর্তন করুন" : "Upload New Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            {form.photo_url && (
              <button
                type="button"
                onClick={() => update("photo_url", "")}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer hover:bg-rose-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {lang === "bn" ? "ছবি সরান" : "Remove Photo"}
              </button>
            )}
          </div>
          <div className="max-w-xs">
            <label className="block text-[11px] font-semibold text-[#5C4B5E] mb-1">
              {lang === "bn" ? "ছবির প্রাইভেসি" : "Photo Privacy"}
            </label>
            <select
              value={form.photo_privacy}
              onChange={(e) => update("photo_privacy", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-xs bg-white"
            >
              <option value="public">
                {lang === "bn" ? "পাবলিক (সবাই দেখতে পারবে)" : "Public (Visible to all)"}
              </option>
              <option value="protected">
                {lang === "bn"
                  ? "প্রটেক্টেড (আগ্রহ গ্রহণ বা আনলক করলে দেখাবে)"
                  : "Protected (Blurred until unlocked/accepted)"}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 1: Basic Info */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF4D8D]">
          {lang === "bn" ? "১. ব্যক্তিগত তথ্য" : "1. Basic Information"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <Field label={lang === "bn" ? "পূর্ণ নাম *" : "Full Name *"}>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => update("full_name", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "প্রোফাইল পরিচালনাকারী" : "Managed By"}>
            <select
              value={form.managed_by}
              onChange={(e) => update("managed_by", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
            >
              <option value="Self">Self</option>
              <option value="Parents">Parents</option>
              <option value="Guardian">Guardian</option>
              <option value="Sibling">Sibling</option>
            </select>
          </Field>
          <Field label={lang === "bn" ? "জন্ম তারিখ" : "Date of Birth"}>
            <input
              type="date"
              value={form.date_of_birth}
              onChange={(e) => update("date_of_birth", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "বৈবাহিক অবস্থা" : "Marital Status"}>
            <select
              value={form.marital_status}
              onChange={(e) => update("marital_status", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
            >
              {MARITAL_STATUSES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label={lang === "bn" ? "উচ্চতা" : "Height"}>
            <input
              type="text"
              value={form.height}
              onChange={(e) => update("height", e.target.value)}
              placeholder={`5' 7"`}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "ধর্ম" : "Religion"}>
            <select
              value={form.religion}
              onChange={(e) => update("religion", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
            >
              {RELIGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <Field label={lang === "bn" ? "মাজহাব / সম্প্রদায়" : "Sect / Community"}>
            <input
              type="text"
              value={form.sect_caste}
              onChange={(e) => update("sect_caste", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "মাতৃভাষা" : "Mother Tongue"}>
            <input
              type="text"
              value={form.mother_tongue}
              onChange={(e) => update("mother_tongue", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
        </div>
      </div>

      {/* Section 2: Location */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF4D8D]">
          {lang === "bn" ? "২. ঠিকানা ও জেলা" : "2. Location & District"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <Field label={lang === "bn" ? "দেশ" : "Country"}>
            <select
              value={form.country}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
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
          </Field>
          <Field label={lang === "bn" ? "বিভাগ / স্টেট" : "Division / State"}>
            {availableDivisions.length > 0 ? (
              <select
                value={form.division}
                onChange={(e) => handleDivisionChange(e.target.value)}
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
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
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            )}
          </Field>
          <Field label={lang === "bn" ? "জেলা" : "District"}>
            {availableDistricts.length > 0 ? (
              <select
                value={form.district}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  const nextThana =
                    form.country === "Bangladesh" && BD_THANAS[nextDist]?.[0]
                      ? BD_THANAS[nextDist][0]
                      : "";
                  setForm((prev) => ({
                    ...prev,
                    district: nextDist,
                    hometown: nextDist,
                    thana: nextThana,
                  }));
                }}
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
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
                onChange={(e) => update("district", e.target.value)}
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            )}
          </Field>
          <Field label={lang === "bn" ? "থানা / উপজেলা" : "Thana / Area"}>
            {availableThanas.length > 0 ? (
              <select
                value={form.thana}
                onChange={(e) => update("thana", e.target.value)}
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
              >
                <option value="">{lang === "bn" ? "থানা নির্বাচন করুন" : "Select Thana"}</option>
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
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            )}
          </Field>
          <Field label={lang === "bn" ? "বর্তমান শহর" : "Current City"}>
            <input
              type="text"
              value={form.current_city}
              onChange={(e) => update("current_city", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "স্থায়ী জেলা / হোমটাউন" : "Hometown"}>
            <input
              type="text"
              value={form.hometown}
              onChange={(e) => update("hometown", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
        </div>
      </div>

      {/* Section 3: Education & Career */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF4D8D]">
          {lang === "bn" ? "৩. শিক্ষা ও পেশা" : "3. Education & Career"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <Field label={lang === "bn" ? "শিক্ষাগত যোগ্যতা" : "Education Level"}>
            <select
              value={form.education_level}
              onChange={(e) => update("education_level", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
            >
              {EDUCATION_LEVELS.map((el) => (
                <option key={el} value={el}>
                  {el}
                </option>
              ))}
            </select>
          </Field>
          <Field label={lang === "bn" ? "ডিগ্রি ও প্রতিষ্ঠান" : "Degree & Institution"}>
            <input
              type="text"
              value={form.education_detail}
              onChange={(e) => update("education_detail", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "পেশা" : "Profession"}>
            <input
              type="text"
              value={form.profession}
              onChange={(e) => update("profession", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "প্রতিষ্ঠান / কোম্পানি" : "Company / Organization"}>
            <input
              type="text"
              value={form.company_org}
              onChange={(e) => update("company_org", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "মাসিক আয়" : "Monthly Income"}>
            <input
              type="text"
              value={form.monthly_income}
              onChange={(e) => update("monthly_income", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
        </div>
      </div>

      {/* Section 4: Family Details */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF4D8D]">
          {lang === "bn" ? "৪. পারিবারিক তথ্য" : "4. Family Information"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Field label={lang === "bn" ? "পরিবারের ধরন" : "Family Type"}>
            <select
              value={form.family_type}
              onChange={(e) => update("family_type", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
            >
              <option value="Nuclear Family">Nuclear Family</option>
              <option value="Joint Family">Joint Family</option>
            </select>
          </Field>
          <Field label={lang === "bn" ? "বাবার পেশা" : "Father's Occupation"}>
            <input
              type="text"
              value={form.father_occupation}
              onChange={(e) => update("father_occupation", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "মায়ের পেশা" : "Mother's Occupation"}>
            <input
              type="text"
              value={form.mother_occupation}
              onChange={(e) => update("mother_occupation", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "ভাই-বোন" : "Siblings"}>
            <input
              type="text"
              value={form.siblings}
              onChange={(e) => update("siblings", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
        </div>
      </div>

      {/* Section 5: Bio & Partner Expectations */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF4D8D]">
          {lang === "bn" ? "৫. নিজের সম্পর্কে ও জীবনসঙ্গী প্রত্যাশা" : "5. Bio & Partner Expectations"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Field label={lang === "bn" ? "প্রত্যাশিত বয়স (সর্বনিম্ন)" : "Partner Min Age"}>
            <input
              type="number"
              min={18}
              max={75}
              value={form.partner_age_min}
              onChange={(e) => update("partner_age_min", Number(e.target.value))}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "প্রত্যাশিত বয়স (সর্বোচ্চ)" : "Partner Max Age"}>
            <input
              type="number"
              min={18}
              max={75}
              value={form.partner_age_max}
              onChange={(e) => update("partner_age_max", Number(e.target.value))}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
          <Field label={lang === "bn" ? "পছন্দের জেলাসমূহ" : "Preferred Districts"}>
            <input
              type="text"
              value={form.partner_districts}
              onChange={(e) => update("partner_districts", e.target.value)}
              className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
            />
          </Field>
        </div>
        <Field label={lang === "bn" ? "নিজের সম্পর্কে (About Me)" : "About Me"}>
          <textarea
            rows={3}
            value={form.about_me}
            onChange={(e) => update("about_me", e.target.value)}
            className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm"
          />
        </Field>
        <Field label={lang === "bn" ? "কেমন জীবনসঙ্গী প্রত্যাশা করেন" : "Partner Expectations"}>
          <textarea
            rows={3}
            value={form.partner_expectations}
            onChange={(e) => update("partner_expectations", e.target.value)}
            className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm"
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-pink-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl border border-pink-200 text-sm font-bold text-[#4A3B4D] hover:bg-pink-50 cursor-pointer"
          >
            {lang === "bn" ? "বাতিল" : "Cancel"}
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white brand-gradient brand-gradient-hover shadow-md shadow-pink-500/20 cursor-pointer disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving
            ? lang === "bn"
              ? "সেভ হচ্ছে..."
              : "Saving..."
            : lang === "bn"
              ? "প্রোফাইল সেভ করুন"
              : "Save Profile Changes"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">{label}</label>
      {children}
    </div>
  );
}
