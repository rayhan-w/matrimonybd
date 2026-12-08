"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Edit3,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { ProfileEditor } from "@/components/ProfileEditor";

export default function MyProfilePage() {
  const { lang, user, myProfile, authLoading, refreshSession } = useApp();
  const [editing, setEditing] = useState(false);

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
        {lang === "bn" ? "প্রোফাইল লোড হচ্ছে..." : "Loading your profile..."}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#1F1622]">
          {lang === "bn" ? "আপনার প্রোফাইল দেখতে সাইন ইন করুন" : "Sign In to View Your Profile"}
        </h1>
        <p className="text-sm text-[#6B5B6E]">
          {lang === "bn"
            ? "নিজের বায়োডাটা দেখা, এডিট করা ও ভেরিফিকেশন স্ট্যাটাস জানতে লগইন করুন।"
            : "Sign in to view, edit your biodata, and check verification status."}
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/auth"
            className="px-6 py-3 rounded-xl text-sm font-bold text-white brand-gradient"
          >
            {lang === "bn" ? "সাইন ইন" : "Sign In"}
          </Link>
          <Link
            href="/register"
            className="px-6 py-3 rounded-xl text-sm font-bold border border-pink-200 bg-white text-[#1F1622]"
          >
            {lang === "bn" ? "অ্যাকাউন্ট তৈরি করুন" : "Create Account"}
          </Link>
        </div>
      </div>
    );
  }

  if (!myProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#1F1622]">
          {lang === "bn" ? "এখনও বায়োডাটা তৈরি করা হয়নি" : "No Biodata Profile Found"}
        </h1>
        <p className="text-sm text-[#6B5B6E]">
          {lang === "bn"
            ? `আপনি ${user.email} (${user.role}) হিসেবে লগইন আছেন।`
            : `Signed in as ${user.email} (${user.role}).`}
        </p>
        <Link
          href={user.role === "admin" ? "/admin" : user.role === "partner" ? "/partner" : "/register"}
          className="inline-block px-6 py-3 rounded-xl text-sm font-bold text-white brand-gradient"
        >
          {user.role === "admin"
            ? "Go to Admin Panel"
            : user.role === "partner"
              ? "Go to Partner Panel"
              : lang === "bn"
                ? "বায়োডাটা তৈরি করুন"
                : "Create Biodata"}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F1622]">
            {lang === "bn" ? "আমার প্রোফাইল" : "My Profile"}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5B6E]">
            {lang === "bn"
              ? "আপনার বায়োডাটা দেখুন, এডিট করুন এবং জেলা ম্যাচ খুঁজুন"
              : "View and edit your biodata, verification status, and district matches"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white brand-gradient shadow-md shadow-pink-500/20 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            {editing
              ? lang === "bn"
                ? "প্রোফাইল দেখুন"
                : "View Profile"
              : lang === "bn"
                ? "প্রোফাইল এডিট করুন"
                : "Edit Profile"}
          </button>
          <Link
            href={`/profiles/${myProfile.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-pink-200 text-xs sm:text-sm font-bold text-[#1F1622] hover:border-[#FF4D8D]"
          >
            <ExternalLink className="w-4 h-4 text-[#FF4D8D]" />
            {lang === "bn" ? "পাবলিক ভিউ" : "Public Preview"}
          </Link>
          <Link
            href="/messages"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1F1622] text-white text-xs sm:text-sm font-bold hover:opacity-90"
          >
            <MessageCircle className="w-4 h-4 text-[#FF4D8D]" />
            {lang === "bn" ? "মেসেজ" : "Messages"}
          </Link>
        </div>
      </div>

      {editing ? (
        <ProfileEditor
          key={`${myProfile.id}-${myProfile.last_active_at}`}
          profile={myProfile}
          lang={lang}
          onSaved={async () => {
            await refreshSession();
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          {/* Hero Summary Card */}
          <div className="card-elevated rounded-3xl p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4">
              <div className="h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-pink-100 bg-pink-50">
                <ProfileAvatar
                  gender={myProfile.gender}
                  variant={myProfile.avatar_variant}
                  photoUrl={myProfile.photo_url}
                  fullName={myProfile.full_name}
                  isProtected={false}
                  canReveal
                  className="w-full h-full"
                />
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-pink-50 border border-pink-200 text-xs font-bold text-[#FF4D8D]">
                  {myProfile.biodata_code}
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-[#1F1622]">
                  {myProfile.gender} · {myProfile.managed_by}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    myProfile.phone_verified
                      ? "bg-emerald-500 text-white"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  {myProfile.phone_verified
                    ? lang === "bn"
                      ? "ফোন ভেরিফায়েড ✓"
                      : "Phone Verified"
                    : lang === "bn"
                      ? "ফোন পেন্ডিং"
                      : "Phone Pending"}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    myProfile.nid_verified
                      ? "bg-emerald-50 border border-emerald-200 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {myProfile.nid_verified
                    ? lang === "bn"
                      ? "NID ভেরিফায়েড ✓"
                      : "NID Verified"
                    : lang === "bn"
                      ? "NID ভেরিফায়েড নয়"
                      : "NID Unverified"}
                </span>
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1F1622]">
                  {myProfile.full_name}
                </h2>
                <p className="text-sm text-[#5C4B5E] mt-1">
                  {myProfile.age} {lang === "bn" ? "বছর" : "yrs"} · {myProfile.height} ·{" "}
                  {myProfile.religion}
                  {myProfile.sect_caste ? ` (${myProfile.sect_caste})` : ""} ·{" "}
                  {myProfile.marital_status}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#4A3B4D]">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#FF4D8D] shrink-0" />
                  <span>
                    {myProfile.profession}
                    {myProfile.company_org ? ` — ${myProfile.company_org}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#FF4D8D] shrink-0" />
                  <span>
                    {myProfile.thana ? `${myProfile.thana}, ` : ""}
                    {myProfile.district}, {myProfile.division}
                  </span>
                </div>
              </div>

              <p className="text-sm text-[#4A3B4D] leading-relaxed bg-pink-50/50 border border-pink-100 rounded-2xl p-4">
                {myProfile.about_me}
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href={`/profiles?district=${encodeURIComponent(myProfile.district)}&gender=${
                    myProfile.gender === "Groom" ? "Bride" : "Groom"
                  }`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-pink-50 border border-pink-200 text-xs font-bold text-[#FF4D8D] hover:bg-pink-100"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {lang === "bn"
                    ? `${myProfile.district} জেলার ম্যাচ দেখুন`
                    : `Browse Matches in ${myProfile.district}`}
                </Link>
                <Link
                  href="/dashboard?tab=verification"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {lang === "bn" ? "NID ও ফোন ভেরিফাই করুন" : "Manage Verification"}
                </Link>
              </div>
            </div>
          </div>

          {/* Assigned District / Regional Partner */}
          {myProfile.assigned_partner && (
            <div className="rounded-2xl bg-indigo-50/80 border border-indigo-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-950">
                    {lang === "bn"
                      ? "আপনার সংশ্লিষ্ট জেলা/আঞ্চলিক পার্টনার:"
                      : "Your Assigned District / Regional Partner:"}{" "}
                    {myProfile.assigned_partner.name} ({myProfile.assigned_partner.partner_type})
                  </p>
                  <p className="text-xs text-indigo-700 mt-0.5">
                    Code: {myProfile.assigned_partner.partner_code} ·{" "}
                    {myProfile.assigned_partner.phone}
                    {myProfile.assigned_partner.email
                      ? ` · ${myProfile.assigned_partner.email}`
                      : ""}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-white text-indigo-700 border border-indigo-200 self-start sm:self-center">
                {myProfile.assigned_partner.district || myProfile.assigned_partner.division || myProfile.country}
              </span>
            </div>
          )}

          {/* Detailed Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <DetailCard
              icon={<GraduationCap className="w-4 h-4 text-[#FF4D8D]" />}
              title={lang === "bn" ? "শিক্ষা ও ক্যারিয়ার" : "Education & Career"}
              rows={[
                [lang === "bn" ? "শিক্ষাগত স্তর" : "Education Level", myProfile.education_level],
                [lang === "bn" ? "বিস্তারিত" : "Degree / Institution", myProfile.education_detail],
                [lang === "bn" ? "পেশা" : "Profession", myProfile.profession],
                [lang === "bn" ? "প্রতিষ্ঠান" : "Organization", myProfile.company_org || "—"],
                [lang === "bn" ? "মাসিক আয়" : "Monthly Income", myProfile.monthly_income || "—"],
              ]}
            />
            <DetailCard
              icon={<Home className="w-4 h-4 text-[#FF4D8D]" />}
              title={lang === "bn" ? "পারিবারিক তথ্য" : "Family Information"}
              rows={[
                [lang === "bn" ? "পরিবারের ধরন" : "Family Type", myProfile.family_type],
                [lang === "bn" ? "বাবার পেশা" : "Father's Occupation", myProfile.father_occupation || "—"],
                [lang === "bn" ? "মায়ের পেশা" : "Mother's Occupation", myProfile.mother_occupation || "—"],
                [lang === "bn" ? "ভাই-বোন" : "Siblings", myProfile.siblings || "—"],
                [lang === "bn" ? "হোমটাউন" : "Hometown", myProfile.hometown],
              ]}
            />
            <DetailCard
              icon={<Users className="w-4 h-4 text-[#FF4D8D]" />}
              title={lang === "bn" ? "অ্যাকাউন্ট ও যোগাযোগ" : "Account & Contact"}
              rows={[
                [lang === "bn" ? "ইমেইল" : "Email", user.email],
                [lang === "bn" ? "মোবাইল" : "Phone", user.phone],
                [lang === "bn" ? "জন্ম তারিখ" : "Date of Birth", myProfile.date_of_birth],
                [lang === "bn" ? "ছবির প্রাইভেসি" : "Photo Privacy", myProfile.photo_privacy],
              ]}
            />
            <DetailCard
              icon={<HeartHandshake className="w-4 h-4 text-[#FF4D8D]" />}
              title={lang === "bn" ? "জীবনসঙ্গী প্রত্যাশা" : "Partner Preferences"}
              rows={[
                [
                  lang === "bn" ? "বয়স সীমা" : "Preferred Age",
                  `${myProfile.partner_age_min} - ${myProfile.partner_age_max} yrs`,
                ],
                [lang === "bn" ? "পছন্দের জেলা" : "Preferred Districts", myProfile.partner_districts],
                [lang === "bn" ? "প্রত্যাশা" : "Expectations", myProfile.partner_expectations],
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}

function DetailCard({
  icon,
  title,
  rows,
}: {
  icon: React.ReactNode;
  title: string;
  rows: Array<[string, string]>;
}) {
  return (
    <div className="card-elevated rounded-2xl p-5 space-y-3">
      <h3 className="font-bold text-sm text-[#1F1622] flex items-center gap-2 border-b border-pink-100 pb-2.5">
        {icon}
        {title}
      </h3>
      <dl className="space-y-2 text-xs sm:text-sm">
        {rows.map(([label, val]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-[#6B5B6E] shrink-0">{label}:</dt>
            <dd className="font-semibold text-[#1F1622] text-right">{val}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
