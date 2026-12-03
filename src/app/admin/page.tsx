"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  Coins,
  CreditCard,
  ExternalLink,
  Globe,
  Package,
  Plus,
  RefreshCw,
  ScanFace,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { CountryRecord, PackageRecord, ProfileRecord } from "@/lib/types";

type AdminTab = "profiles" | "verifications" | "countries" | "packages" | "transactions";

interface AdminProfileItem extends ProfileRecord {
  email: string;
  phone: string;
  interests_remaining: number;
  contacts_remaining: number;
  package_name_en: string | null;
  nid_number: string | null;
  selfie_submitted: boolean;
}

interface AdminStats {
  totalUsers: number;
  totalProfiles: number;
  totalBrides: number;
  totalGrooms: number;
  nidVerifiedCount: number;
  faceVerifiedCount: number;
  featuredCount: number;
  suspendedCount: number;
  totalInterests: number;
  acceptedInterests: number;
  totalMessages: number;
  totalTransactions: number;
  totalRevenueBdt: number;
}

interface AdminTransaction {
  id: number;
  trx_id: string;
  payment_method: string;
  amount_bdt: number;
  status: string;
  created_at: string;
  email: string;
  phone: string;
  package_name: string;
}

export default function AdminPage() {
  const { lang, user, authLoading, refreshSession } = useApp();
  const [tab, setTab] = useState<AdminTab>("profiles");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [profiles, setProfiles] = useState<AdminProfileItem[]>([]);
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [countries, setCountries] = useState<CountryRecord[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "featured" | "suspended" | "unverified">(
    "all"
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Add country form
  const [newCountryEn, setNewCountryEn] = useState("");
  const [newCountryBn, setNewCountryBn] = useState("");
  const [newCountryCode, setNewCountryCode] = useState("");
  const [newCountryOrder, setNewCountryOrder] = useState(20);
  const [addingCountry, setAddingCountry] = useState(false);

  // Admin inline login form state (when not logged in as admin)
  const [emailInput, setEmailInput] = useState("");
  const [passInput, setPassInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const isAdmin = user?.role === "admin";

  const reloadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        stats: AdminStats;
        profiles: AdminProfileItem[];
        packages: PackageRecord[];
        countries: CountryRecord[];
        transactions: AdminTransaction[];
      };
      setStats(data.stats);
      setProfiles(data.profiles);
      setPackages(data.packages);
      setCountries(data.countries || []);
      setTransactions(data.transactions);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            stats: AdminStats;
            profiles: AdminProfileItem[];
            packages: PackageRecord[];
            countries: CountryRecord[];
            transactions: AdminTransaction[];
          } | null
        ) => {
          if (!active || !data) return;
          setStats(data.stats);
          setProfiles(data.profiles);
          setPackages(data.packages);
          setCountries(data.countries || []);
          setTransactions(data.transactions);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleAdminLogin = async (idVal: string, passVal: string) => {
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
      if (data.user?.role !== "admin") {
        setLoginError("This account does not have Admin privileges.");
        return;
      }
      await refreshSession();
    } finally {
      setLoggingIn(false);
    }
  };

  const updateProfileFlag = async (
    profileId: number,
    patch: Record<string, boolean | number>,
    msg: string
  ) => {
    setBusyId(profileId);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/profiles", {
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

  const deleteProfile = async (profileId: number, fullName: string) => {
    setBusyId(profileId);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/profiles?profileId=${profileId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await reloadOverview();
        setNotice(`Deleted ${fullName}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAddCountry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCountryEn.trim()) return;
    setAddingCountry(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/countries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name_en: newCountryEn.trim(),
          name_bn: newCountryBn.trim() || newCountryEn.trim(),
          code: newCountryCode.trim(),
          sort_order: newCountryOrder,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice(data.error || "Could not add country");
        return;
      }
      setNewCountryEn("");
      setNewCountryBn("");
      setNewCountryCode("");
      await reloadOverview();
      setNotice(`Added country: ${newCountryEn.trim()}`);
    } finally {
      setAddingCountry(false);
    }
  };

  const toggleCountryActive = async (c: CountryRecord) => {
    setBusyId(c.id);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/countries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: c.id, is_active: !c.is_active }),
      });
      if (res.ok) {
        await reloadOverview();
        setNotice(`${c.name_en} is now ${!c.is_active ? "Active" : "Hidden"}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const deleteCountry = async (c: CountryRecord) => {
    setBusyId(c.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/countries?id=${c.id}`, { method: "DELETE" });
      if (res.ok) {
        await reloadOverview();
        setNotice(`Removed country: ${c.name_en}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
        Loading Admin Panel...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="hero-gradient py-14 px-4">
        <div className="max-w-md mx-auto card-elevated rounded-3xl p-7 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#1F1622] text-[#FF4D8D] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#1F1622]">
              {lang === "bn" ? "অ্যাডমিন প্যানেল লগইন" : "Admin Control Panel"}
            </h1>
            <p className="text-xs text-[#6B5B6E]">
              {lang === "bn"
                ? "প্রোফাইল মডারেশন, ভেরিফিকেশন ও প্যাকেজ পরিচালনার জন্য অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করুন।"
                : "Sign in with an administrator account to manage biodatas, verifications, and packages."}
            </p>
          </div>

          {loginError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {loginError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAdminLogin(emailInput, passInput);
            }}
            className="space-y-3.5"
          >
            <input
              type="text"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="admin@demo.bd"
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
              {loggingIn ? "Signing In..." : "Sign In as Admin"}
            </button>
          </form>

          <div className="pt-3 border-t border-pink-100">
            <button
              type="button"
              disabled={loggingIn}
              onClick={() => void handleAdminLogin("admin@demo.bd", "admin1234")}
              className="w-full py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-xs font-bold text-[#1F1622] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#FF4D8D]" />
              {lang === "bn" ? "১-ক্লিক ডেমো অ্যাডমিন লগইন" : "1-Click Demo Admin Login (admin@demo.bd)"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredProfiles = profiles.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.full_name.toLowerCase().includes(q) ||
      p.biodata_code.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q) ||
      p.profession.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (filterMode === "featured") return p.is_featured;
    if (filterMode === "suspended") return Boolean(p.is_suspended);
    if (filterMode === "unverified") return !p.nid_verified || !p.face_verified;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F1622] text-white text-[11px] font-bold mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF4D8D]" />
            ADMIN PANEL
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F1622]">
            {lang === "bn" ? "ম্যাট্রিমনি বিডি অ্যাডমিন কন্ট্রোল" : "MatrimonyBD Admin Dashboard"}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void reloadOverview()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-pink-200 text-xs font-bold text-[#1F1622] hover:border-[#FF4D8D] cursor-pointer self-start"
        >
          <RefreshCw className="w-4 h-4 text-[#FF4D8D]" />
          {lang === "bn" ? "রিফ্রেশ করুন" : "Refresh Data"}
        </button>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiCard
            label={lang === "bn" ? "মোট প্রোফাইল" : "Total Biodatas"}
            value={`${stats.totalProfiles}`}
            sub={`${stats.totalBrides} Brides · ${stats.totalGrooms} Grooms`}
          />
          <KpiCard
            label={lang === "bn" ? "ভেরিফায়েড" : "Verified Status"}
            value={`${stats.nidVerifiedCount} NID`}
            sub={`${stats.faceVerifiedCount} Face Verified`}
          />
          <KpiCard
            label={lang === "bn" ? "মডারেশন" : "Moderation"}
            value={`${stats.featuredCount} Featured`}
            sub={`${stats.suspendedCount} Suspended`}
          />
          <KpiCard
            label={lang === "bn" ? "এনগেজমেন্ট" : "Match Activity"}
            value={`${stats.totalInterests} Interests`}
            sub={`${stats.acceptedInterests} Accepted · ${stats.totalMessages} Msgs`}
          />
          <KpiCard
            label={lang === "bn" ? "মোট আয়" : "Revenue"}
            value={`৳${stats.totalRevenueBdt}`}
            sub={`${stats.totalTransactions} Transactions`}
          />
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-pink-100 pb-3">
        {(
          [
            { id: "profiles", label: lang === "bn" ? "ইউজার ও বায়োডাটা" : "Users & Profiles", icon: Users },
            {
              id: "verifications",
              label: lang === "bn" ? "ভেরিফিকেশন কিউ" : "Verification Queue",
              icon: BadgeCheck,
            },
            {
              id: "countries",
              label: lang === "bn" ? "দেশ ম্যানেজার" : "Countries",
              icon: Globe,
            },
            { id: "packages", label: lang === "bn" ? "প্যাকেজ ম্যানেজার" : "Packages", icon: Package },
            {
              id: "transactions",
              label: lang === "bn" ? "পেমেন্ট হিস্ট্রি" : "Transactions",
              icon: CreditCard,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                active
                  ? "bg-[#FF4D8D] text-white shadow-sm"
                  : "bg-white border border-pink-100 text-[#4A3B4D] hover:border-pink-300"
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      {/* TAB 1: USERS & PROFILES */}
      {tab === "profiles" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6B5B6E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, MBD code, email, district..."
                className="w-full rounded-xl border border-pink-200 bg-white pl-10 pr-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["all", "featured", "unverified", "suspended"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilterMode(m)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                    filterMode === m
                      ? "bg-[#1F1622] text-white border-[#1F1622]"
                      : "bg-white text-[#4A3B4D] border-pink-200"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="card-elevated rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-pink-50/70 text-[#5C4B5E] border-b border-pink-100">
                <tr>
                  <th className="p-3.5 font-bold">Biodata</th>
                  <th className="p-3.5 font-bold">Contact & Plan</th>
                  <th className="p-3.5 font-bold">Badges</th>
                  <th className="p-3.5 font-bold">Credits (I / C)</th>
                  <th className="p-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {filteredProfiles.map((p) => (
                  <tr
                    key={p.id}
                    className={p.is_suspended ? "bg-rose-50/40" : "hover:bg-pink-50/20"}
                  >
                    <td className="p-3.5">
                      <div className="font-bold text-[#1F1622] flex items-center gap-1.5">
                        <span>{p.full_name}</span>
                        <Link
                          href={`/profiles/${p.id}`}
                          className="text-[#FF4D8D] hover:underline"
                          title="Open Biodata"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                      <p className="text-xs text-[#6B5B6E]">
                        {p.biodata_code} · {p.gender} · {p.age}y · {p.district}
                      </p>
                    </td>
                    <td className="p-3.5 text-xs">
                      <p className="font-medium text-[#1F1622]">{p.email}</p>
                      <p className="text-[#6B5B6E]">{p.phone}</p>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-pink-50 text-[#FF4D8D] text-[10px] font-bold">
                        {p.package_name_en || "Free Starter"}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            void updateProfileFlag(
                              p.id,
                              { is_featured: !p.is_featured },
                              `Updated Featured status for ${p.full_name}`
                            )
                          }
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            p.is_featured
                              ? "bg-amber-400 text-amber-950"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {p.is_featured ? "★ Featured" : "Feature"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            void updateProfileFlag(
                              p.id,
                              { nid_verified: !p.nid_verified },
                              `Updated NID badge for ${p.full_name}`
                            )
                          }
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            p.nid_verified
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          NID {p.nid_verified ? "✓" : "○"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            void updateProfileFlag(
                              p.id,
                              { face_verified: !p.face_verified },
                              `Updated Face badge for ${p.full_name}`
                            )
                          }
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            p.face_verified
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          Face {p.face_verified ? "✓" : "○"}
                        </button>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-[#1F1622]">
                          {p.interests_remaining}I · {p.contacts_remaining}C
                        </span>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            void updateProfileFlag(
                              p.id,
                              {
                                interests_remaining: p.interests_remaining + 10,
                                contacts_remaining: p.contacts_remaining + 5,
                              },
                              `Added +10 Interests & +5 Contacts to ${p.full_name}`
                            )
                          }
                          title="Grant +10 Interests & +5 Contacts"
                          className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold hover:bg-amber-100 cursor-pointer"
                        >
                          <Coins className="w-3 h-3" />
                          +10/+5
                        </button>
                      </div>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() =>
                          void updateProfileFlag(
                            p.id,
                            { is_suspended: !p.is_suspended },
                            `${p.is_suspended ? "Reactivated" : "Suspended"} ${p.full_name}`
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                          p.is_suspended
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        <Ban className="w-3 h-3" />
                        {p.is_suspended ? "Activate" : "Suspend"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => void deleteProfile(p.id, p.full_name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: VERIFICATION QUEUE */}
      {tab === "verifications" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {profiles.map((p) => (
            <div key={p.id} className="card-elevated rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-[#1F1622]">{p.full_name}</h3>
                  <p className="text-xs text-[#6B5B6E]">
                    {p.biodata_code} · {p.phone}
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-pink-50 text-[#FF4D8D]">
                  {p.gender}
                </span>
              </div>

              <div className="rounded-xl bg-pink-50/50 border border-pink-100 p-3 text-xs space-y-1">
                <p>
                  <strong>Submitted NID:</strong> {p.nid_number || "Not submitted yet"}
                </p>
                <p>
                  <strong>Selfie Check:</strong>{" "}
                  {p.selfie_submitted ? "Submitted" : "Manual / Pending"}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() =>
                    void updateProfileFlag(
                      p.id,
                      { phone_verified: !p.phone_verified },
                      `Toggled Phone verification for ${p.full_name}`
                    )
                  }
                  className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    p.phone_verified
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Phone
                </button>
                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() =>
                    void updateProfileFlag(
                      p.id,
                      { nid_verified: !p.nid_verified },
                      `Toggled NID verification for ${p.full_name}`
                    )
                  }
                  className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    p.nid_verified
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <BadgeCheck className="w-3.5 h-3.5" />
                  NID
                </button>
                <button
                  type="button"
                  disabled={busyId === p.id}
                  onClick={() =>
                    void updateProfileFlag(
                      p.id,
                      { face_verified: !p.face_verified },
                      `Toggled Face verification for ${p.full_name}`
                    )
                  }
                  className={`py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    p.face_verified
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <ScanFace className="w-3.5 h-3.5" />
                  Face
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: COUNTRIES MANAGER */}
      {tab === "countries" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCountry}
            className="lg:col-span-4 card-elevated rounded-2xl p-5 space-y-3.5"
          >
            <h2 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#FF4D8D]" />
              {lang === "bn" ? "নতুন দেশ যোগ করুন" : "Add New Country"}
            </h2>
            <p className="text-xs text-[#6B5B6E]">
              {lang === "bn"
                ? "এখানে যোগ করা দেশগুলো রেজিস্ট্রেশন ও সার্চ ফিল্টারে স্বয়ংক্রিয়ভাবে দেখাবে।"
                : "Countries added here immediately appear in Registration & Search filters."}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Country Name (English) *
              </label>
              <input
                type="text"
                required
                value={newCountryEn}
                onChange={(e) => setNewCountryEn(e.target.value)}
                placeholder="e.g. Germany, Singapore, Qatar"
                className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Country Name (বাংলা)
              </label>
              <input
                type="text"
                value={newCountryBn}
                onChange={(e) => setNewCountryBn(e.target.value)}
                placeholder="যেমন: জার্মানি, সিঙ্গাপুর"
                className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  ISO Code
                </label>
                <input
                  type="text"
                  value={newCountryCode}
                  onChange={(e) => setNewCountryCode(e.target.value)}
                  placeholder="DE"
                  maxLength={6}
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Sort Order
                </label>
                <input
                  type="number"
                  value={newCountryOrder}
                  onChange={(e) => setNewCountryOrder(Number(e.target.value))}
                  className="w-full rounded-xl border border-pink-200 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={addingCountry}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-white brand-gradient flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {addingCountry
                ? "Adding..."
                : lang === "bn"
                  ? "দেশ যোগ করুন"
                  : "Add Country"}
            </button>
          </form>

          <div className="lg:col-span-8 card-elevated rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-pink-50/70 text-[#5C4B5E] border-b border-pink-100">
                <tr>
                  <th className="p-3.5 font-bold">Order</th>
                  <th className="p-3.5 font-bold">Country (EN / বাংলা)</th>
                  <th className="p-3.5 font-bold">Code</th>
                  <th className="p-3.5 font-bold">Status</th>
                  <th className="p-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {countries.map((c) => (
                  <tr key={c.id} className={!c.is_active ? "opacity-60 bg-slate-50" : ""}>
                    <td className="p-3.5 font-mono text-xs text-[#6B5B6E]">{c.sort_order}</td>
                    <td className="p-3.5">
                      <p className="font-bold text-[#1F1622]">{c.name_en}</p>
                      <p className="text-xs text-[#6B5B6E]">{c.name_bn}</p>
                    </td>
                    <td className="p-3.5 font-mono font-semibold text-xs">{c.code || "—"}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          c.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {c.is_active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => void toggleCountryActive(c)}
                        className="px-3 py-1.5 rounded-lg bg-pink-50 text-[#FF4D8D] hover:bg-pink-100 text-[11px] font-bold cursor-pointer"
                      >
                        {c.is_active ? "Hide" : "Enable"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => void deleteCountry(c)}
                        className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PACKAGES MANAGER */}
      {tab === "packages" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <PackageEditorCard
              key={`${pkg.id}-${pkg.price_bdt}-${pkg.interests_quota}-${pkg.contacts_quota}-${pkg.is_popular}`}
              pkg={pkg}
              onSaved={async () => {
                await reloadOverview();
                setNotice(`Updated package ${pkg.name_en}`);
              }}
            />
          ))}
        </div>
      )}

      {/* TAB 4: TRANSACTIONS */}
      {tab === "transactions" && (
        <div className="card-elevated rounded-2xl overflow-x-auto">
          {transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B5B6E]">
              No package purchases recorded yet.
            </div>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-pink-50/70 text-[#5C4B5E] border-b border-pink-100">
                <tr>
                  <th className="p-3.5 font-bold">Trx ID</th>
                  <th className="p-3.5 font-bold">Member</th>
                  <th className="p-3.5 font-bold">Package</th>
                  <th className="p-3.5 font-bold">Method</th>
                  <th className="p-3.5 font-bold">Amount</th>
                  <th className="p-3.5 font-bold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="p-3.5 font-mono font-bold text-[#1F1622]">{t.trx_id}</td>
                    <td className="p-3.5">
                      <p className="font-semibold text-[#1F1622]">{t.email}</p>
                      <p className="text-xs text-[#6B5B6E]">{t.phone}</p>
                    </td>
                    <td className="p-3.5 font-semibold">{t.package_name}</td>
                    <td className="p-3.5">{t.payment_method}</td>
                    <td className="p-3.5 font-bold text-emerald-700">৳{t.amount_bdt}</td>
                    <td className="p-3.5 text-xs text-[#6B5B6E]">{t.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card-elevated rounded-2xl p-4">
      <p className="text-xs font-semibold text-[#6B5B6E]">{label}</p>
      <p className="text-xl font-extrabold text-[#1F1622] mt-1">{value}</p>
      <p className="text-[11px] text-[#FF4D8D] font-medium mt-0.5">{sub}</p>
    </div>
  );
}

function PackageEditorCard({
  pkg,
  onSaved,
}: {
  pkg: PackageRecord;
  onSaved: () => Promise<void>;
}) {
  const [price, setPrice] = useState(pkg.price_bdt);
  const [days, setDays] = useState(pkg.duration_days);
  const [interests, setInterests] = useState(pkg.interests_quota);
  const [contacts, setContacts] = useState(pkg.contacts_quota);
  const [popular, setPopular] = useState(pkg.is_popular);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/packages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: pkg.id,
          price_bdt: price,
          duration_days: days,
          interests_quota: interests,
          contacts_quota: contacts,
          is_popular: popular,
        }),
      });
      if (res.ok) {
        await onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="card-elevated rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-base text-[#1F1622]">{pkg.name_en}</h3>
          <p className="text-xs text-[#6B5B6E]">{pkg.name_bn}</p>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-pink-50 text-[#FF4D8D]">
          {pkg.slug}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div>
          <label className="block font-semibold text-[#5C4B5E] mb-1">Price (BDT)</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#5C4B5E] mb-1">Days</label>
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#5C4B5E] mb-1">Interests</label>
          <input
            type="number"
            value={interests}
            onChange={(e) => setInterests(Number(e.target.value))}
            className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#5C4B5E] mb-1">Contacts</label>
          <input
            type="number"
            value={contacts}
            onChange={(e) => setContacts(Number(e.target.value))}
            className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-semibold text-[#4A3B4D] cursor-pointer">
        <input
          type="checkbox"
          checked={popular}
          onChange={(e) => setPopular(e.target.checked)}
          className="accent-[#FF4D8D]"
        />
        Mark as Most Popular
      </label>

      <button
        type="submit"
        disabled={saving}
        className="w-full py-2.5 rounded-xl text-xs font-bold text-white brand-gradient cursor-pointer disabled:opacity-60"
      >
        {saving ? "Saving..." : "Update Package"}
      </button>
    </form>
  );
}
