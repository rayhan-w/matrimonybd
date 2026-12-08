"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Heart,
  Home,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Unlock,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import type { ProfileRecord } from "@/lib/types";

function ProfileDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t, lang, user, refreshSession } = useApp();

  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [interestNote, setInterestNote] = useState("");
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [chatText, setChatText] = useState("");
  const [busy, setBusy] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch(`/api/profiles/${id}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { profile: ProfileRecord };
        setProfile(data.profile);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    fetch(`/api/profiles/${id}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { profile: ProfileRecord } | null) => {
        if (active && data) setProfile(data.profile);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleShortlist = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }
    if (!profile) return;
    setBusy(true);
    try {
      const res = await fetch("/api/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: profile.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { shortlisted: boolean };
        setProfile({ ...profile, is_shortlisted: data.shortlisted });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendInterest = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }
    if (!profile) return;
    setBusy(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/interests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: profile.id, note: interestNote }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (res.status === 402) {
        router.push("/packages");
        return;
      }
      if (!res.ok) {
        setActionMsg(data.message || data.error || "Could not send interest");
        return;
      }
      setShowNoteBox(false);
      setInterestNote("");
      await Promise.all([loadProfile(), refreshSession()]);
      setActionMsg(
        lang === "bn" ? "ইন্টারেস্ট সফলভাবে পাঠানো হয়েছে!" : "Interest sent successfully!"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockContact = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }
    if (!profile) return;
    setBusy(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/contacts/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: profile.id }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (res.status === 402) {
        router.push("/packages");
        return;
      }
      if (!res.ok) {
        setActionMsg(data.message || data.error || "Could not unlock contact");
        return;
      }
      await Promise.all([loadProfile(), refreshSession()]);
      setActionMsg(
        lang === "bn"
          ? "কন্টাক্ট তথ্য আনলক করা হয়েছে!"
          : "Contact details unlocked successfully!"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !chatText.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverUserId: profile.user_id, body: chatText }),
      });
      if (res.ok) {
        setChatText("");
        setActionMsg(
          lang === "bn"
            ? "মেসেজ পাঠানো হয়েছে! সম্পূর্ণ চ্যাট দেখতে মেসেজ পেজে যান।"
            : "Message sent! Open Messages to continue the full conversation."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="h-96 rounded-3xl bg-pink-50 animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#1F1622]">Profile Not Found</h1>
        <Link
          href="/profiles"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient"
        >
          {t.profileDetail.backToBrowse}
        </Link>
      </div>
    );
  }

  const isOwn = user?.id === profile.user_id;
  const canRevealPhoto =
    isOwn || Boolean(profile.contact_unlocked) || profile.interest_status === "accepted";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <Link
        href="/profiles"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#6B5B6E] hover:text-[#FF4D8D]"
      >
        <ArrowLeft className="w-4 h-4" />
        {t.profileDetail.backToBrowse}
      </Link>

      {actionMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center justify-between">
          <span>{actionMsg}</span>
          <Link href="/dashboard" className="underline font-semibold">
            {t.nav.dashboard}
          </Link>
        </div>
      )}

      {/* Top Hero Card */}
      <div className="card-elevated rounded-3xl p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-7 items-center">
        <div className="md:col-span-4 min-w-0">
          <div className="relative h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-pink-100 bg-pink-50">
            <ProfileAvatar
              gender={profile.gender}
              variant={profile.avatar_variant}
              photoUrl={profile.photo_url}
              fullName={profile.full_name}
              isProtected={profile.photo_privacy === "protected"}
              canReveal={canRevealPhoto}
              className="w-full h-full"
            />
          </div>
          {profile.photo_privacy === "protected" && !canRevealPhoto && (
            <p className="text-[11px] text-center text-[#6B5B6E] mt-2">
              {t.profileDetail.photoProtectedNote}
            </p>
          )}
        </div>

        <div className="md:col-span-8 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-pink-50 border border-pink-200 text-xs font-bold text-[#FF4D8D]">
              {t.profileDetail.biodataId}: {profile.biodata_code}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-[#1F1622]">
              {t.profileDetail.managedBy}: {profile.managed_by}
            </span>
            {profile.phone_verified && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500 text-white text-xs font-semibold">
                <Phone className="w-3.5 h-3.5" />
                {t.labels.phoneVerified}
              </span>
            )}
            {profile.nid_verified && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <BadgeCheck className="w-3.5 h-3.5" />
                {t.labels.nidVerified}
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F1622]">
              {profile.full_name}
            </h1>
            <p className="text-sm sm:text-base text-[#5C4B5E] mt-1">
              {profile.age} {t.featured.years} · {profile.height} · {profile.religion} (
              {profile.sect_caste || "General"}) · {profile.marital_status}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#4A3B4D]">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#FF4D8D] shrink-0" />
              <span>
                {profile.profession} — {profile.company_org}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FF4D8D] shrink-0" />
              <span>
                {profile.current_city} ({profile.hometown})
              </span>
            </div>
          </div>

          <p className="text-sm text-[#4A3B4D] leading-relaxed bg-pink-50/50 border border-pink-100 rounded-2xl p-4">
            {profile.about_me}
          </p>

          {/* Action Buttons */}
          {isOwn ? (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white brand-gradient shadow-md shadow-pink-500/20"
              >
                {lang === "bn" ? "আমার প্রোফাইল ও এডিট" : "My Profile & Edit"}
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-pink-200 bg-white text-[#1F1622]"
              >
                {t.nav.dashboard}
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {profile.interest_status === "accepted" ? (
                <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-sm font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.profileDetail.interestAccepted}
                </span>
              ) : profile.interest_status === "pending" ? (
                <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-100 text-amber-800 text-sm font-bold">
                  <Sparkles className="w-4 h-4" />
                  {t.profileDetail.interestSent}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowNoteBox((p) => !p)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white brand-gradient brand-gradient-hover shadow-md shadow-pink-500/20 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {t.profileDetail.sendInterest}
                </button>
              )}

              {!profile.contact_unlocked && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUnlockContact}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#1F1622] text-white hover:bg-[#352639] cursor-pointer"
                >
                  <Unlock className="w-4 h-4 text-amber-400" />
                  {t.profileDetail.unlockContact}
                </button>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={handleShortlist}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                  profile.is_shortlisted
                    ? "bg-pink-50 border-[#FF4D8D] text-[#FF4D8D]"
                    : "bg-white border-pink-200 text-[#4A3B4D] hover:border-[#FF4D8D]"
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${profile.is_shortlisted ? "fill-[#FF4D8D]" : ""}`}
                />
                {profile.is_shortlisted
                  ? t.profileDetail.shortlisted
                  : t.profileDetail.shortlist}
              </button>
            </div>
          )}

          {showNoteBox && !isOwn && (
            <div className="rounded-2xl border border-pink-200 bg-white p-4 space-y-3">
              <label className="block text-xs font-semibold text-[#1F1622]">
                {lang === "bn"
                  ? "ইন্টারেস্টের সাথে একটি ভদ্র বার্তা লিখুন (ঐচ্ছিক)"
                  : "Add a respectful introduction note (optional)"}
              </label>
              <textarea
                rows={2}
                value={interestNote}
                onChange={(e) => setInterestNote(e.target.value)}
                placeholder={
                  lang === "bn"
                    ? "আসসালামু আলাইকুম, আমাদের পরিবার আপনাদের বায়োডাটা পছন্দ করেছে..."
                    : "Assalamu Alaikum / Hello, our family appreciated your biodata..."
                }
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNoteBox(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#6B5B6E]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSendInterest}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white brand-gradient cursor-pointer"
                >
                  {lang === "bn" ? "নিশ্চিত করে পাঠান" : "Confirm & Send (1 Credit)"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {/* Personal Information */}
          <section className="card-elevated rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1622] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#FF4D8D]" />
              {t.profileDetail.basicInfo}
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <InfoRow label={t.labels.age} value={`${profile.age} ${t.featured.years}`} />
              <InfoRow label={t.labels.height} value={profile.height} />
              <InfoRow label={t.labels.religion} value={profile.religion} />
              <InfoRow label={t.labels.sect} value={profile.sect_caste || "—"} />
              <InfoRow label={t.labels.motherTongue} value={profile.mother_tongue} />
              <InfoRow label={t.labels.maritalStatus} value={profile.marital_status} />
              <InfoRow
                label={lang === "bn" ? "দেশ" : "Country"}
                value={profile.country || "Bangladesh"}
              />
              <InfoRow label={t.labels.location} value={profile.current_city} />
              <InfoRow
                label={t.labels.hometown}
                value={`${profile.thana ? `${profile.thana}, ` : ""}${profile.hometown}, ${profile.division}`}
              />
            </dl>
          </section>

          {/* Education & Career */}
          <section className="card-elevated rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1622] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#FF4D8D]" />
              {t.profileDetail.educationCareer}
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <InfoRow label={t.labels.education} value={profile.education_detail} />
              <InfoRow label={t.labels.profession} value={profile.profession} />
              <InfoRow label={t.labels.organization} value={profile.company_org || "—"} />
              <InfoRow label={t.labels.income} value={profile.monthly_income || "—"} />
            </dl>
          </section>

          {/* Family Background */}
          <section className="card-elevated rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1622] flex items-center gap-2">
              <Home className="w-5 h-5 text-[#FF4D8D]" />
              {t.profileDetail.familyInfo}
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <InfoRow label={t.labels.familyType} value={profile.family_type} />
              <InfoRow label={t.labels.father} value={profile.father_occupation || "—"} />
              <InfoRow label={t.labels.mother} value={profile.mother_occupation || "—"} />
              <InfoRow label={t.labels.siblings} value={profile.siblings || "—"} />
            </dl>
          </section>

          {/* Partner Expectations */}
          <section className="card-elevated rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F1622] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF4D8D]" />
              {t.profileDetail.partnerExpectations}
            </h2>
            <p className="text-sm text-[#4A3B4D] leading-relaxed">
              {profile.partner_expectations}
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2 border-t border-pink-100">
              <InfoRow
                label={t.labels.preferredAge}
                value={`${profile.partner_age_min} – ${profile.partner_age_max} ${t.featured.years}`}
              />
              <InfoRow
                label={t.labels.preferredDistricts}
                value={profile.partner_districts}
              />
            </dl>
          </section>
        </div>

        {/* Right Sidebar: Verification & Direct Contact */}
        <div className="lg:col-span-4 space-y-6 min-w-0">
          {/* Verification Status */}
          <div className="card-elevated rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              {t.profileDetail.verificationTitle}
            </h3>
            <div className="space-y-2.5 text-sm">
              <VerifyRow label={t.labels.phoneVerified} ok={profile.phone_verified} pendingText={t.labels.pending} />
              <VerifyRow label={t.labels.nidVerified} ok={profile.nid_verified} pendingText={t.labels.pending} />
            </div>
          </div>

          {/* Direct Contact Card */}
          <div className="card-elevated rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
              <Phone className="w-5 h-5 text-[#FF4D8D]" />
              {t.profileDetail.contactBoxTitle}
            </h3>

            {!user ? (
              <div className="space-y-3 text-sm text-[#5C4B5E]">
                <p>{t.profileDetail.signInPrompt}</p>
                <Link
                  href="/auth"
                  className="block text-center py-2.5 rounded-xl font-bold text-white brand-gradient"
                >
                  {t.nav.signIn}
                </Link>
              </div>
            ) : profile.contact_unlocked ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2 text-sm">
                  <p className="flex items-center gap-2 font-semibold text-emerald-900">
                    <Phone className="w-4 h-4 text-emerald-600" />
                    {profile.contact_phone}
                  </p>
                  <p className="flex items-center gap-2 text-emerald-800 break-all">
                    <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                    {profile.contact_email}
                  </p>
                </div>

                {!isOwn && (
                  <form onSubmit={handleSendMessage} className="space-y-2.5 pt-2 border-t border-pink-100">
                    <label className="text-xs font-semibold text-[#1F1622] flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4 text-[#FF4D8D]" />
                      {t.profileDetail.sendMessage}
                    </label>
                    <textarea
                      rows={3}
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder={
                        lang === "bn"
                          ? "সরাসরি মেসেজ লিখুন..."
                          : "Write a direct message..."
                      }
                      className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                    />
                    <button
                      type="submit"
                      disabled={busy || !chatText.trim()}
                      className="w-full py-2.5 rounded-xl text-xs font-bold text-white brand-gradient cursor-pointer disabled:opacity-50"
                    >
                      {t.profileDetail.sendMessage}
                    </button>
                    <Link
                      href={`/messages?peer=${profile.user_id}`}
                      className="block w-full text-center py-2.5 rounded-xl text-xs font-bold bg-[#1F1622] text-white hover:opacity-90"
                    >
                      {lang === "bn" ? "পূর্ণ চ্যাট খুলুন" : "Open Full Chat"}
                    </Link>
                  </form>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-sm text-[#5C4B5E]">
                <div className="rounded-xl bg-pink-50/70 border border-pink-100 p-4 flex items-start gap-3">
                  <Lock className="w-5 h-5 text-[#FF4D8D] shrink-0 mt-0.5" />
                  <p className="text-xs leading-relaxed">
                    {t.profileDetail.contactLockedDesc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUnlockContact}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#1F1622] text-white hover:bg-[#352639] cursor-pointer"
                >
                  {t.profileDetail.unlockContact} (1 Credit)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-pink-50/40 rounded-xl px-3.5 py-2.5 border border-pink-100/70 min-w-0">
      <dt className="text-xs text-[#6B5B6E] font-medium">{label}</dt>
      <dd className="text-sm font-semibold text-[#1F1622] mt-0.5 break-words">{value}</dd>
    </div>
  );
}

function VerifyRow({
  label,
  ok,
  pendingText,
}: {
  label: string;
  ok: boolean;
  pendingText: string;
}) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-pink-50 last:border-b-0">
      <span className="text-[#4A3B4D] font-medium">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
          <CheckCircle2 className="w-3.5 h-3.5" />
          OK
        </span>
      ) : (
        <span className="text-xs font-medium text-[#6B5B6E]">{pendingText}</span>
      )}
    </div>
  );
}

export default function ProfileDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-12">
          <div className="h-96 rounded-3xl bg-pink-50 animate-pulse" />
        </div>
      }
    >
      <ProfileDetailContent />
    </Suspense>
  );
}
