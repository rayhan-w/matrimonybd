"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Building2,
  ExternalLink,
  Eye,
  Globe,
  Lock,
  MapPin,
  PhoneCall,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { PartnerRecord, ProfileRecord } from "@/lib/types";

interface PartnerCustomerItem extends ProfileRecord {
  email: string;
  phone: string;
  nid_number: string | null;
  nid_image_url: string | null;
  nid_status: string;
  phone_verify_requested: boolean;
  phone_to_verify: string | null;
  review_note: string | null;
  submitted_at: string | null;
}

interface PartnerStats {
  totalAssigned: number;
  phoneVerifiedCount: number;
  nidVerifiedCount: number;
  pendingPhoneCount: number;
  pendingNidCount: number;
}

export default function PartnerPanelPage() {
  const { lang, user, authLoading, refreshSession } = useApp();
  const [partner, setPartner] = useState<PartnerRecord | null>(null);
  const [stats, setStats] = useState<PartnerStats | null>(null);
  const [customers, setCustomers] = useState<PartnerCustomerItem[]>([]);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<
    "all" | "pending_phone" | "pending_nid" | "verified"
  >("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [previewNid, setPreviewNid] = useState<PartnerCustomerItem | null>(null);

  // Login form state
  const [emailInput, setEmailInput] = useState("");
  const [passInput, setPassInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const isPartner = user?.role === "partner";

  const reloadOverview = useCallback(async () => {
    const res = await fetch("/api/partner/overview", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        partner: PartnerRecord;
        stats: PartnerStats;
        customers: PartnerCustomerItem[];
      };
      setPartner(data.partner);
      setStats(data.stats);
      setCustomers(data.customers);
    }
  }, []);

  useEffect(() => {
    if (!isPartner) return;
    let active = true;
    fetch("/api/partner/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            partner: PartnerRecord;
            stats: PartnerStats;
            customers: PartnerCustomerItem[];
          } | null
        ) => {
          if (!active || !data) return;
          setPartner(data.partner);
          setStats(data.stats);
          setCustomers(data.customers);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isPartner]);

  const handlePartnerLogin = async (idVal: string, passVal: string) => {
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: idVal, password: passVal }),
      });
      const data = (await res.json()) as { error?: string; user?: { role: string } };
      if (!res.ok) {
        setLoginError(data.error || "Sign in failed");
        return;
      }
      if (data.user?.role !== "partner") {
        setLoginError("This account does not have Partner Panel access.");
        return;
      }
      await refreshSession();
    } finally {
      setLoggingIn(false);
    }
  };

  const updateCustomerFlag = async (
    profileId: number,
    patch: Record<string, boolean | string>,
    msg: string
  ) => {
    setBusyId(profileId);
    setNotice(null);
    try {
      const res = await fetch("/api/partner/profiles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, ...patch }),
      });
      if (res.ok) {
        await reloadOverview();
        setNotice(msg);
      }
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
        Loading Partner Panel...
      </div>
    );
  }

  if (!isPartner) {
    return (
      <div className="hero-gradient py-14 px-4">
        <div className="max-w-md mx-auto card-elevated rounded-3xl p-7 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto">
              <Building2 className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#1F1622]">
              {lang === "bn" ? "পার্টনার প্যানেল লগইন" : "Partner Panel Sign In"}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5B6E]">
              {lang === "bn"
                ? "আপনার ডিভিশন, জেলা বা চ্যানেল পার্টনার অ্যাকাউন্ট দিয়ে লগইন করুন"
                : "Sign in with your Channel, Divisional, or Branch Partner account"}
            </p>
          </div>

          {user && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
              Signed in as <strong>{user.email}</strong> ({user.role}). Sign in with a Partner
              account below.
            </div>
          )}

          {loginError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {loginError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handlePartnerLogin(emailInput, passInput);
            }}
            className="space-y-3.5"
          >
            <input
              type="text"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="dhaka-div@matrimonybd.example"
              className="w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-pink-200 bg-white px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl text-sm font-bold text-white brand-gradient cursor-pointer"
            >
              {loggingIn ? "Signing In..." : "Sign In as Partner"}
            </button>
          </form>

          <div className="pt-3 border-t border-pink-100 space-y-2">
            <p className="text-[11px] font-bold text-[#6B5B6E] flex items-center gap-1">
              <Lock className="w-3 h-3 text-[#FF4D8D]" />
              {lang === "bn" ? "১-ক্লিক ডেমো পার্টনার লগইন:" : "1-Click Demo Partner Logins:"}
            </p>
            <button
              type="button"
              disabled={loggingIn}
              onClick={() => void handlePartnerLogin("dhaka-div@matrimonybd.example", "partner1234")}
              className="w-full py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold text-indigo-950 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Dhaka Divisional Partner (dhaka-div@matrimonybd.example)
            </button>
            <button
              type="button"
              disabled={loggingIn}
              onClick={() => void handlePartnerLogin("ctg-div@matrimonybd.example", "partner1234")}
              className="w-full py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-xs font-bold text-[#1F1622] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#FF4D8D]" />
              Chattogram Divisional Partner (ctg-div@matrimonybd.example)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredCustomers = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.full_name.toLowerCase().includes(q) ||
      c.biodata_code.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q) ||
      c.thana.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filterMode === "pending_phone") return !c.phone_verified;
    if (filterMode === "pending_nid") return !c.nid_verified;
    if (filterMode === "verified") return c.phone_verified && c.nid_verified;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Partner Header Banner */}
      <div className="card-elevated rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-indigo-50/80 via-white to-pink-50/70">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold">
              <Building2 className="w-3.5 h-3.5" />
              {partner?.partner_type || "PARTNER PANEL"}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-pink-200 text-[11px] font-bold text-[#1F1622]">
              <Globe className="w-3.5 h-3.5 text-[#FF4D8D]" />
              {partner?.country || "Bangladesh"}
            </span>
            <span className="font-mono text-xs font-bold text-[#FF4D8D]">
              {partner?.partner_code}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1F1622]">
            {partner?.name || "Partner Workspace"}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C4B5E] flex items-center gap-1.5 flex-wrap">
            <MapPin className="w-3.5 h-3.5 text-[#FF4D8D]" />
            <span>
              Territory:{" "}
              <strong>
                {[partner?.country, partner?.division, partner?.district, partner?.thana]
                  .filter(Boolean)
                  .join(" → ")}
              </strong>
            </span>
            <span>·</span>
            <span>{partner?.phone}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void reloadOverview()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-pink-200 text-xs font-bold text-[#1F1622] hover:border-[#FF4D8D] cursor-pointer self-start"
        >
          <RefreshCw className="w-4 h-4 text-[#FF4D8D]" />
          {lang === "bn" ? "রিফ্রেশ করুন" : "Refresh Customers"}
        </button>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="card-elevated rounded-2xl p-4">
            <p className="text-xs font-semibold text-[#6B5B6E]">
              {lang === "bn" ? "মোট কাস্টমার" : "Assigned Customers"}
            </p>
            <p className="text-2xl font-extrabold text-[#1F1622] mt-1">{stats.totalAssigned}</p>
            <p className="text-[11px] text-indigo-700 font-medium mt-0.5">
              Auto-assigned by territory
            </p>
          </div>
          <div className="card-elevated rounded-2xl p-4">
            <p className="text-xs font-semibold text-[#6B5B6E]">
              {lang === "bn" ? "ফোন ভেরিফায়েড" : "Phone Verified"}
            </p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
              {stats.phoneVerifiedCount}
            </p>
            <p className="text-[11px] text-amber-700 font-medium mt-0.5">
              {stats.pendingPhoneCount} awaiting call check
            </p>
          </div>
          <div className="card-elevated rounded-2xl p-4">
            <p className="text-xs font-semibold text-[#6B5B6E]">
              {lang === "bn" ? "NID ভেরিফায়েড" : "NID Approved"}
            </p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
              {stats.nidVerifiedCount}
            </p>
            <p className="text-[11px] text-amber-700 font-medium mt-0.5">
              {stats.pendingNidCount} card pics pending
            </p>
          </div>
          <div className="card-elevated rounded-2xl p-4">
            <p className="text-xs font-semibold text-[#6B5B6E]">
              {lang === "bn" ? "আপনার ডিভিশন" : "Assigned Division"}
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-[#FF4D8D] mt-1 truncate">
              {partner?.division || partner?.country}
            </p>
            <p className="text-[11px] text-[#6B5B6E] mt-0.5">{partner?.country}</p>
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      {/* Search & Filters */}
      <div className="card-elevated rounded-2xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-[#6B5B6E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === "bn"
                ? "নাম, আইডি, ফোন বা জেলা খুঁজুন..."
                : "Search name, code, phone, or district..."
            }
            className="w-full rounded-xl border border-pink-200 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: `All (${customers.length})` },
              { id: "pending_phone", label: "Pending Call" },
              { id: "pending_nid", label: "Pending NID" },
              { id: "verified", label: "Verified ✓" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                filterMode === f.id
                  ? "bg-[#FF4D8D] text-white"
                  : "bg-pink-50 text-[#4A3B4D] hover:bg-pink-100"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Assigned Customers Grid */}
      {filteredCustomers.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-[#FF4D8D] mx-auto" />
          <p className="text-sm font-bold text-[#1F1622]">
            {lang === "bn"
              ? "এই ফিল্টারে কোনো কাস্টমার পাওয়া যায়নি।"
              : "No customers found in your territory for this filter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCustomers.map((c) => {
            const callPhone = c.phone_to_verify || c.phone;
            return (
              <div key={c.id} className="card-elevated rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-sm text-[#1F1622] truncate">{c.full_name}</h3>
                      <Link
                        href={`/profiles/${c.id}`}
                        className="text-[#FF4D8D] shrink-0"
                        title="View Public Biodata"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                    <p className="text-xs text-[#6B5B6E]">
                      {c.biodata_code} · {c.gender} · {c.age}y · {c.profession}
                    </p>
                    <p className="text-[11px] text-[#4A3B4D] mt-0.5">
                      {[c.division, c.district, c.thana].filter(Boolean).join(" → ")} ({c.country})
                    </p>
                  </div>
                </div>

                {/* Phone Call Check */}
                <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#1F1622] flex items-center gap-1.5">
                      <PhoneCall className="w-3.5 h-3.5 text-[#FF4D8D]" />
                      {callPhone}
                    </span>
                    <a
                      href={`tel:${callPhone.replace(/\s+/g, "")}`}
                      className="px-2.5 py-1 rounded-lg bg-[#1F1622] text-white text-[11px] font-bold"
                    >
                      Call
                    </a>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-bold text-[11px] ${
                        c.phone_verified ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {c.phone_verified ? "Phone Verified ✓" : "Call Pending"}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() =>
                        void updateCustomerFlag(
                          c.id,
                          { phone_verified: !c.phone_verified },
                          `${c.phone_verified ? "Revoked" : "Verified"} phone call for ${c.full_name}`
                        )
                      }
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        c.phone_verified
                          ? "bg-emerald-600 text-white"
                          : "bg-white border border-amber-300 text-amber-900"
                      }`}
                    >
                      {c.phone_verified ? "Verified ✓" : "Approve Call"}
                    </button>
                  </div>
                </div>

                {/* NID Card Image & Approval */}
                <div className="rounded-xl bg-pink-50/50 border border-pink-100 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#1F1622]">
                      NID: {c.nid_number || "Not submitted"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.nid_verified
                          ? "bg-emerald-100 text-emerald-800"
                          : c.nid_status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {c.nid_verified ? "Approved" : c.nid_status}
                    </span>
                  </div>

                  {c.nid_image_url ? (
                    <button
                      type="button"
                      onClick={() => setPreviewNid(c)}
                      className="w-full rounded-lg border border-pink-200 bg-white p-1.5 hover:border-[#FF4D8D] cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.nid_image_url}
                        alt={`NID Card of ${c.full_name}`}
                        className="w-full h-24 object-contain rounded"
                      />
                      <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#FF4D8D]">
                        <Eye className="w-3 h-3" />
                        Inspect NID Photo
                      </span>
                    </button>
                  ) : (
                    <p className="text-[11px] text-[#6B5B6E] italic">No NID picture yet.</p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() =>
                        void updateCustomerFlag(
                          c.id,
                          { nid_verified: true, nid_status: "approved", review_note: "" },
                          `Approved NID for ${c.full_name}`
                        )
                      }
                      className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        c.nid_verified
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5" />
                      {c.nid_verified ? "Approved ✓" : "Approve NID"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() =>
                        void updateCustomerFlag(
                          c.id,
                          {
                            nid_verified: false,
                            nid_status: "rejected",
                            review_note: "Partner review: please re-upload clear NID photo.",
                          },
                          `Marked NID rejected for ${c.full_name}`
                        )
                      }
                      className="py-1.5 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* NID Inspection Modal */}
      {previewNid && previewNid.nid_image_url && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-pink-100 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-[#1F1622]">
                  NID Inspection — {previewNid.full_name} ({previewNid.biodata_code})
                </h3>
                <p className="text-xs text-[#6B5B6E]">
                  NID: <strong>{previewNid.nid_number || "—"}</strong> · Phone: {previewNid.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewNid(null)}
                className="p-1.5 rounded-lg bg-pink-50 text-[#1F1622] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-pink-100 p-2 max-h-[60vh] overflow-auto flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewNid.nid_image_url}
                alt={`NID Card of ${previewNid.full_name}`}
                className="max-w-full max-h-[55vh] object-contain rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  await updateCustomerFlag(
                    previewNid.id,
                    { nid_verified: false, nid_status: "rejected" },
                    `Rejected NID for ${previewNid.full_name}`
                  );
                  setPreviewNid(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-pointer"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateCustomerFlag(
                    previewNid.id,
                    { nid_verified: true, nid_status: "approved", review_note: "" },
                    `Approved NID for ${previewNid.full_name}`
                  );
                  setPreviewNid(null);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 cursor-pointer"
              >
                Approve NID ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
