"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Check,
  Coins,
  Heart,
  Inbox,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCog,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MessagingCenter } from "@/components/MessagingCenter";
import { ProfileCard } from "@/components/ProfileCard";
import { ProfileEditor } from "@/components/ProfileEditor";
import type { InterestItem, ProfileRecord } from "@/lib/types";

type DashTab =
  | "received"
  | "sent"
  | "shortlist"
  | "contacts"
  | "messages"
  | "biodata"
  | "verification";

function DashboardContent() {
  const { lang, user, myProfile, authLoading, unreadMessages, refreshSession } = useApp();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as DashTab) || "received";
  const isWelcome = searchParams.get("welcome") === "1";
  const [tab, setTab] = useState<DashTab>(initialTab);

  const [received, setReceived] = useState<InterestItem[]>([]);
  const [sent, setSent] = useState<InterestItem[]>([]);
  const [shortlisted, setShortlisted] = useState<ProfileRecord[]>([]);
  const [unlockedContacts, setUnlockedContacts] = useState<ProfileRecord[]>([]);
  const [districtMatches, setDistrictMatches] = useState<ProfileRecord[]>([]);

  // Verification state
  const [nidInput, setNidInput] = useState("");
  const [nidImageInput, setNidImageInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [verificationInfo, setVerificationInfo] = useState<{
    nid_number: string | null;
    nid_image_url: string | null;
    nid_status: string;
    phone_verify_requested: boolean;
    phone_to_verify: string | null;
    review_note: string | null;
  } | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    const targetGender = myProfile?.gender === "Groom" ? "Bride" : "Groom";
    const districtQs = myProfile?.district
      ? `/api/profiles?district=${encodeURIComponent(myProfile.district)}&gender=${targetGender}`
      : null;

    const [intRes, shortRes, contactRes, verRes, distRes] = await Promise.all([
      fetch("/api/interests", { cache: "no-store" }),
      fetch("/api/shortlist", { cache: "no-store" }),
      fetch("/api/contacts/unlock", { cache: "no-store" }),
      fetch("/api/verification", { cache: "no-store" }),
      districtQs ? fetch(districtQs, { cache: "no-store" }) : Promise.resolve(null),
    ]);

    if (verRes.ok) {
      const vd = (await verRes.json()) as {
        verification: typeof verificationInfo;
      };
      setVerificationInfo(vd.verification);
      if (vd.verification?.nid_number) setNidInput(vd.verification.nid_number);
      if (vd.verification?.nid_image_url) setNidImageInput(vd.verification.nid_image_url);
      if (vd.verification?.phone_to_verify) setPhoneInput(vd.verification.phone_to_verify);
    }

    if (intRes.ok) {
      const d = (await intRes.json()) as {
        received: InterestItem[];
        sent: InterestItem[];
      };
      setReceived(d.received);
      setSent(d.sent);
    }
    if (shortRes.ok) {
      const d = (await shortRes.json()) as { profiles: ProfileRecord[] };
      setShortlisted(d.profiles);
    }
    if (contactRes.ok) {
      const d = (await contactRes.json()) as { profiles: ProfileRecord[] };
      setUnlockedContacts(d.profiles);
    }
    if (distRes && distRes.ok) {
      const d = (await distRes.json()) as { profiles: ProfileRecord[] };
      setDistrictMatches(
        (d.profiles || []).filter((p) => p.user_id !== user.id).slice(0, 3)
      );
    }
  }, [user, myProfile]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const targetGender = myProfile?.gender === "Groom" ? "Bride" : "Groom";
    const districtQs = myProfile?.district
      ? `/api/profiles?district=${encodeURIComponent(myProfile.district)}&gender=${targetGender}`
      : null;

    Promise.all([
      fetch("/api/interests", { cache: "no-store" }),
      fetch("/api/shortlist", { cache: "no-store" }),
      fetch("/api/contacts/unlock", { cache: "no-store" }),
      fetch("/api/verification", { cache: "no-store" }),
      districtQs ? fetch(districtQs, { cache: "no-store" }) : Promise.resolve(null),
    ])
      .then(async ([intRes, shortRes, contactRes, verRes, distRes]) => {
        if (!active) return;
        if (verRes.ok) {
          const vd = (await verRes.json()) as { verification: typeof verificationInfo };
          if (active && vd.verification) {
            setVerificationInfo(vd.verification);
            if (vd.verification.nid_number) setNidInput(vd.verification.nid_number);
            if (vd.verification.nid_image_url) setNidImageInput(vd.verification.nid_image_url);
            if (vd.verification.phone_to_verify) setPhoneInput(vd.verification.phone_to_verify);
          }
        }
        if (intRes.ok) {
          const d = (await intRes.json()) as { received: InterestItem[]; sent: InterestItem[] };
          if (active) {
            setReceived(d.received);
            setSent(d.sent);
          }
        }
        if (shortRes.ok) {
          const d = (await shortRes.json()) as { profiles: ProfileRecord[] };
          if (active) setShortlisted(d.profiles);
        }
        if (contactRes.ok) {
          const d = (await contactRes.json()) as { profiles: ProfileRecord[] };
          if (active) setUnlockedContacts(d.profiles);
        }
        if (distRes && distRes.ok) {
          const d = (await distRes.json()) as { profiles: ProfileRecord[] };
          if (active) {
            setDistrictMatches((d.profiles || []).filter((p) => p.user_id !== user.id).slice(0, 3));
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user, myProfile]);

  const handleInterestAction = async (
    interestId: number,
    status: "accepted" | "declined"
  ) => {
    const res = await fetch("/api/interests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interestId, status }),
    });
    if (res.ok) {
      await loadDashboardData();
    }
  };

  const handleNidFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setStatusMsg(
        lang === "bn"
          ? "NID কার্ডের ছবি ১ MB এর কম হতে হবে।"
          : "NID image must be under 1MB."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setNidImageInput(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVerify = async (type: "nid" | "phone") => {
    setVerifying(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          nidNumber: nidInput,
          nidImageUrl: nidImageInput,
          phoneNumber: phoneInput || user?.phone,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMsg(data.error || "Verification request failed");
        return;
      }
      await Promise.all([refreshSession(), loadDashboardData()]);
      setStatusMsg(
        type === "nid"
          ? lang === "bn"
            ? "আপনার NID কার্ডের ছবি ও নম্বর অ্যাডমিন প্যানেলে পাঠানো হয়েছে। যাচাই শেষে অ্যাপ্রুভ হবে।"
            : "Your NID card picture and number have been submitted to Admin for review."
          : lang === "bn"
            ? "আপনার ফোন নম্বর অ্যাডমিন প্যানেলে পাঠানো হয়েছে—কল করে যাচাই শেষে অ্যাপ্রুভ করা হবে।"
            : "Phone number submitted—Admin or your Regional Partner will call to verify."
      );
    } finally {
      setVerifying(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
        Loading dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#1F1622]">
          {lang === "bn" ? "ড্যাশবোর্ড দেখতে সাইন ইন করুন" : "Sign In to Access Your Dashboard"}
        </h1>
        <p className="text-sm text-[#6B5B6E]">
          {lang === "bn"
            ? "আপনার ইন্টারেস্ট, শর্টলিস্ট, মেসেজ ও ভেরিফিকেশন পরিচালনা করুন।"
            : "Manage your received interests, shortlisted biodatas, messages, and verification badges."}
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/auth"
            className="px-6 py-3 rounded-xl text-sm font-bold text-white brand-gradient"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-6 py-3 rounded-xl text-sm font-bold border border-pink-200 bg-white text-[#1F1622]"
          >
            Create Biodata
          </Link>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: DashTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }> = [
    {
      id: "received",
      label: lang === "bn" ? "প্রাপ্ত ইন্টারেস্ট" : "Received",
      icon: Inbox,
      count: received.length,
    },
    {
      id: "sent",
      label: lang === "bn" ? "প্রেরিত ইন্টারেস্ট" : "Sent",
      icon: Send,
      count: sent.length,
    },
    {
      id: "shortlist",
      label: lang === "bn" ? "শর্টলিস্ট" : "Shortlist",
      icon: Heart,
      count: shortlisted.length,
    },
    {
      id: "contacts",
      label: lang === "bn" ? "আনলকড কন্টাক্ট" : "Unlocked",
      icon: Phone,
      count: unlockedContacts.length,
    },
    {
      id: "messages",
      label: lang === "bn" ? "মেসেজ" : "Messages",
      icon: MessageCircle,
      count: unreadMessages > 0 ? unreadMessages : undefined,
    },
    {
      id: "biodata",
      label: lang === "bn" ? "প্রোফাইল এডিট" : "Edit Profile",
      icon: UserCog,
    },
    {
      id: "verification",
      label: lang === "bn" ? "ভেরিফিকেশন" : "Verification",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Top Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="card-elevated rounded-2xl p-5 flex items-center justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#6B5B6E]">
              {myProfile?.biodata_code || "My Account"}
            </p>
            <h1 className="text-lg font-extrabold text-[#1F1622] truncate">
              {myProfile?.full_name || user.email}
            </h1>
            <p className="text-xs text-[#6B5B6E] mt-0.5 truncate">
              {myProfile?.profession} · {myProfile?.district}
            </p>
          </div>
          {myProfile && (
            <div className="flex flex-col gap-1.5 shrink-0">
              <Link
                href="/profile"
                className="px-3 py-1.5 rounded-xl bg-pink-50 text-[#FF4D8D] text-xs font-bold text-center"
              >
                {lang === "bn" ? "প্রোফাইল" : "My Profile"}
              </Link>
              <Link
                href={`/profiles/${myProfile.id}`}
                className="px-3 py-1 rounded-xl border border-pink-200 text-[#4A3B4D] text-[11px] font-semibold text-center"
              >
                {lang === "bn" ? "প্রিভিউ" : "Preview"}
              </Link>
            </div>
          )}
        </div>

        <div className="card-elevated rounded-2xl p-5 flex items-center justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#6B5B6E]">
              {lang === "bn" ? "মেম্বারশিপ ও ক্রেডিট" : "Membership Credits"}
            </p>
            <p className="text-base sm:text-lg font-extrabold text-[#1F1622] mt-0.5">
              {user.interests_remaining} Interests · {user.contacts_remaining} Contacts
            </p>
            <p className="text-xs text-emerald-700 font-semibold truncate">
              {user.package_name_en
                ? lang === "bn"
                  ? user.package_name_bn
                  : user.package_name_en
                : "Starter Plan"}
            </p>
          </div>
          <Link
            href="/packages"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold text-white brand-gradient shrink-0"
          >
            <Coins className="w-3.5 h-3.5" />
            Upgrade
          </Link>
        </div>

        <div className="card-elevated rounded-2xl p-5 flex items-center justify-between gap-3 min-w-0 md:col-span-2 lg:col-span-1">
          <div>
            <p className="text-xs font-semibold text-[#6B5B6E]">
              {lang === "bn" ? "ভেরিফিকেশন স্ট্যাটাস" : "Verification Badges"}
            </p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  myProfile?.phone_verified
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                Phone {myProfile?.phone_verified ? "✓" : "Pending"}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  myProfile?.nid_verified
                    ? "bg-emerald-100 text-emerald-800"
                    : verificationInfo?.nid_status === "pending"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-600"
                }`}
              >
                NID{" "}
                {myProfile?.nid_verified
                  ? "✓"
                  : verificationInfo?.nid_status === "pending"
                    ? "In Review"
                    : "○"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab("verification")}
            className="px-3 py-1.5 rounded-xl border border-pink-200 text-xs font-bold text-[#1F1622] cursor-pointer"
          >
            Verify
          </button>
        </div>
      </div>

      {isWelcome && myProfile && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              {lang === "bn"
                ? `স্বাগতম ${myProfile.full_name}! আপনার অ্যাকাউন্ট ও বায়োডাটা তৈরি হয়েছে।`
                : `Welcome ${myProfile.full_name}! Your account & biodata (${myProfile.biodata_code}) are live.`}
            </p>
            <p className="text-xs text-emerald-800">
              {myProfile.assigned_partner
                ? lang === "bn"
                  ? `আপনার জেলা (${myProfile.district}) অনুযায়ী "${myProfile.assigned_partner.name}" পার্টনারকে অ্যাসাইন করা হয়েছে।`
                  : `Assigned to your regional partner "${myProfile.assigned_partner.name}" for ${myProfile.district}.`
                : lang === "bn"
                  ? `আপনার জেলা (${myProfile.district}) অনুযায়ী পার্টনার ম্যাচ নিচে দেখুন।`
                  : `Explore suggested matches in ${myProfile.district} below.`}
            </p>
          </div>
          <Link
            href={`/profiles?district=${encodeURIComponent(myProfile.district)}&gender=${
              myProfile.gender === "Groom" ? "Bride" : "Groom"
            }`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shrink-0"
          >
            <MapPin className="w-3.5 h-3.5" />
            {lang === "bn"
              ? `${myProfile.district} জেলার ম্যাচ দেখুন`
              : `View ${myProfile.district} Matches`}
          </Link>
        </div>
      )}

      {myProfile?.assigned_partner && (
        <div className="rounded-2xl bg-indigo-50/80 border border-indigo-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-indigo-950">
                {lang === "bn" ? "আপনার আঞ্চলিক কো-অর্ডিনেটর:" : "Your Assigned Local Partner:"}{" "}
                {myProfile.assigned_partner.name} ({myProfile.assigned_partner.partner_type})
              </p>
              <p className="text-[11px] text-indigo-700">
                Code: {myProfile.assigned_partner.partner_code} ·{" "}
                {myProfile.assigned_partner.phone}
                {myProfile.assigned_partner.email
                  ? ` · ${myProfile.assigned_partner.email}`
                  : ""}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white text-indigo-700 border border-indigo-200 self-start sm:self-center">
            {myProfile.thana ? `${myProfile.thana}, ` : ""}
            {myProfile.district}, {myProfile.country}
          </span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-pink-100 pb-3">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? "bg-[#FF4D8D] text-white shadow-sm"
                  : "bg-white border border-pink-100 text-[#4A3B4D] hover:border-pink-300"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-pink-50 text-[#FF4D8D]"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* TAB: RECEIVED INTERESTS */}
      {tab === "received" && (
        <div className="space-y-4">
          {received.length === 0 ? (
            <EmptyBox text="No received interests yet." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {received.map((item) => (
                <div key={item.id} className="card-elevated rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/profiles/${item.profile.id}`}
                        className="font-bold text-base text-[#1F1622] hover:text-[#FF4D8D]"
                      >
                        {item.profile.full_name} ({item.profile.biodata_code})
                      </Link>
                      <p className="text-xs text-[#6B5B6E]">
                        {item.profile.age} yrs · {item.profile.profession} ·{" "}
                        {item.profile.district}
                      </p>
                    </div>
                    <StatusPill status={item.status} />
                  </div>
                  {item.note && (
                    <p className="text-xs text-[#4A3B4D] bg-pink-50/60 rounded-xl p-3">
                      &ldquo;{item.note}&rdquo;
                    </p>
                  )}
                  {item.status === "pending" && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleInterestAction(item.id, "accepted")}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleInterestAction(item.id, "declined")}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SENT INTERESTS */}
      {tab === "sent" && (
        <div className="space-y-4">
          {sent.length === 0 ? (
            <EmptyBox text="You haven't sent any interests yet." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sent.map((item) => (
                <div key={item.id} className="card-elevated rounded-2xl p-5 flex items-center justify-between gap-4">
                  <div>
                    <Link
                      href={`/profiles/${item.profile.id}`}
                      className="font-bold text-base text-[#1F1622] hover:text-[#FF4D8D]"
                    >
                      {item.profile.full_name} ({item.profile.biodata_code})
                    </Link>
                    <p className="text-xs text-[#6B5B6E]">
                      {item.profile.age} yrs · {item.profile.profession} · {item.profile.district}
                    </p>
                  </div>
                  <StatusPill status={item.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SHORTLIST */}
      {tab === "shortlist" && (
        <div>
          {shortlisted.length === 0 ? (
            <EmptyBox text="No shortlisted profiles yet." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {shortlisted.map((p) => (
                <ProfileCard
                  key={p.id}
                  profile={p}
                  onShortlistChange={() => void loadDashboardData()}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: UNLOCKED CONTACTS */}
      {tab === "contacts" && (
        <div>
          {unlockedContacts.length === 0 ? (
            <EmptyBox text="No unlocked contacts yet." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {unlockedContacts.map((p) => (
                <div key={p.id} className="card-elevated rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/profiles/${p.id}`}
                      className="font-bold text-base text-[#1F1622] hover:text-[#FF4D8D]"
                    >
                      {p.full_name} ({p.biodata_code})
                    </Link>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      Unlocked
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#1F1622]">Phone: {p.contact_phone}</p>
                  <p className="text-xs text-[#6B5B6E]">Email: {p.contact_email}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: MESSAGES */}
      {tab === "messages" && <MessagingCenter />}

      {/* TAB: MY BIODATA */}
      {tab === "biodata" && myProfile && (
        <ProfileEditor
          key={`${myProfile.id}-${myProfile.last_active_at}`}
          profile={myProfile}
          lang={lang}
          onSaved={async () => {
            await refreshSession();
            setStatusMsg(
              lang === "bn" ? "বায়োডাটা ও প্রোফাইল আপডেট হয়েছে!" : "Profile & biodata updated successfully!"
            );
          }}
        />
      )}

      {/* TAB: VERIFICATION CENTER */}
      {tab === "verification" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Phone Call Verification (No OTP) */}
          <div className="card-elevated rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-[#FF4D8D]" />
                {lang === "bn" ? "ফোন কল ভেরিফিকেশন (OTP ছাড়া)" : "Phone Call Verification (No OTP)"}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  myProfile?.phone_verified
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {myProfile?.phone_verified
                  ? lang === "bn"
                    ? "ভেরিফায়েড ✓"
                    : "Verified ✓"
                  : lang === "bn"
                    ? "অ্যাডমিন কলের অপেক্ষায়"
                    : "Pending Admin Call"}
              </span>
            </div>
            <p className="text-xs text-[#6B5B6E]">
              {lang === "bn"
                ? "আপনার মোবাইল নম্বরে কোনো OTP কোড যাবে না। অ্যাডমিন বা আঞ্চলিক পার্টনার সরাসরি কল দিয়ে যাচাই করে অ্যাপ্রুভ করবেন।"
                : "No SMS OTP is required. Our Admin or Regional Partner will call your mobile number to confirm and approve."}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                {lang === "bn" ? "আপনার মোবাইল নম্বর" : "Mobile Number to Verify"}
              </label>
              <input
                type="tel"
                value={phoneInput || user.phone}
                onChange={(e) => setPhoneInput(e.target.value)}
                disabled={Boolean(myProfile?.phone_verified)}
                placeholder="+88017..."
                className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
              />
            </div>
            <button
              type="button"
              disabled={verifying || Boolean(myProfile?.phone_verified)}
              onClick={() => void handleVerify("phone")}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#1F1622] text-white cursor-pointer disabled:opacity-50"
            >
              {myProfile?.phone_verified
                ? lang === "bn"
                  ? "ফোন ভেরিফায়েড ✓"
                  : "Phone Verified ✓"
                : verificationInfo?.phone_verify_requested
                  ? lang === "bn"
                    ? "নম্বর পাঠানো আছে — পুনরায় রিকোয়েস্ট দিন"
                    : "Update Call Verification Request"
                  : lang === "bn"
                    ? "কল ভেরিফিকেশন রিকোয়েস্ট দিন"
                    : "Request Verification Call"}
            </button>
          </div>

          {/* Card 2: NID Card Photo & Number Submission */}
          <div className="card-elevated rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-emerald-600" />
                {lang === "bn" ? "NID কার্ডের ছবি ও নম্বর যাচাই" : "NID Card Picture Verification"}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  myProfile?.nid_verified
                    ? "bg-emerald-100 text-emerald-800"
                    : verificationInfo?.nid_status === "rejected"
                      ? "bg-rose-100 text-rose-800"
                      : verificationInfo?.nid_status === "pending"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                }`}
              >
                {myProfile?.nid_verified
                  ? "Approved ✓"
                  : verificationInfo?.nid_status === "rejected"
                    ? "Rejected"
                    : verificationInfo?.nid_status === "pending"
                      ? "Pending Review"
                      : "Not Submitted"}
              </span>
            </div>

            <p className="text-xs text-[#6B5B6E]">
              {lang === "bn"
                ? "আপনার জাতীয় পরিচয়পত্রের (NID) নম্বর ও কার্ডের পরিষ্কার ছবি দিন। অ্যাডমিন প্যানেল থেকে যাচাই করে অ্যাপ্রুভ করা হবে। আলাদা ফেস ভেরিফিকেশন লাগবে না।"
                : "Submit your NID number and a clear photo of your NID card. Admin will inspect the card photo and approve it—no separate face check needed."}
            </p>

            {verificationInfo?.review_note && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                <strong>Admin Note:</strong> {verificationInfo.review_note}
              </div>
            )}

            <input
              type="text"
              value={nidInput}
              onChange={(e) => setNidInput(e.target.value)}
              disabled={Boolean(myProfile?.nid_verified)}
              placeholder="10, 13, or 17 digit NID Number (e.g. 1997269123456)"
              className="w-full rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
            />

            <div className="space-y-2">
              <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-pink-300 bg-pink-50/40 px-4 py-3 text-xs font-bold text-[#FF4D8D] cursor-pointer hover:bg-pink-50">
                <Upload className="w-4 h-4" />
                {nidImageInput
                  ? lang === "bn"
                    ? "NID কার্ডের ছবি পরিবর্তন করুন"
                    : "Change NID Card Picture"
                  : lang === "bn"
                    ? "NID কার্ডের ছবি আপলোড করুন (JPG/PNG)"
                    : "Upload NID Card Picture (JPG/PNG)"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={Boolean(myProfile?.nid_verified)}
                  onChange={handleNidFileChange}
                  className="hidden"
                />
              </label>

              {nidImageInput && (
                <div className="rounded-xl border border-pink-100 bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={nidImageInput}
                    alt="NID Card Preview"
                    className="w-full max-h-40 object-contain rounded-lg"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={verifying || Boolean(myProfile?.nid_verified)}
              onClick={() => void handleVerify("nid")}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white brand-gradient cursor-pointer disabled:opacity-50"
            >
              {myProfile?.nid_verified
                ? lang === "bn"
                  ? "NID অ্যাপ্রুভ হয়েছে ✓"
                  : "NID Approved ✓"
                : verificationInfo?.nid_status === "pending"
                  ? lang === "bn"
                    ? "পুনরায় NID ছবি সাবমিট করুন"
                    : "Update NID Submission"
                  : lang === "bn"
                    ? "অ্যাডমিন যাচাইয়ের জন্য পাঠান"
                    : "Submit NID for Admin Approval"}
            </button>
          </div>
        </div>
      )}

      {/* District Matches Section */}
      {myProfile && districtMatches.length > 0 && (
        <section className="space-y-4 pt-2 border-t border-pink-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#1F1622] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF4D8D]" />
                {lang === "bn"
                  ? `আপনার জেলার (${myProfile.district}) ম্যাচসমূহ`
                  : `Suggested Matches in ${myProfile.district}`}
              </h2>
              <p className="text-xs text-[#6B5B6E]">
                {lang === "bn"
                  ? "আপনার জেলার বর্তমান সক্রিয় বায়োডাটাগুলো দেখুন"
                  : "Compatible biodatas from your home district"}
              </p>
            </div>
            <Link
              href={`/profiles?district=${encodeURIComponent(myProfile.district)}&gender=${
                myProfile.gender === "Groom" ? "Bride" : "Groom"
              }`}
              className="text-xs font-bold text-[#FF4D8D] hover:underline"
            >
              {lang === "bn" ? "সবগুলো দেখুন →" : "See all →"}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {districtMatches.map((p) => (
              <ProfileCard
                key={p.id}
                profile={p}
                onShortlistChange={() => void loadDashboardData()}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles =
    status === "accepted"
      ? "bg-emerald-100 text-emerald-800"
      : status === "declined"
        ? "bg-rose-100 text-rose-800"
        : "bg-amber-100 text-amber-800";
  return (
    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${styles}`}>
      {status}
    </span>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="card-elevated rounded-2xl p-10 text-center space-y-3">
      <p className="text-sm font-medium text-[#6B5B6E]">{text}</p>
      <Link
        href="/profiles"
        className="inline-block px-5 py-2.5 rounded-xl text-xs font-bold text-white brand-gradient"
      >
        Browse Profiles
      </Link>
    </div>
  );
}
