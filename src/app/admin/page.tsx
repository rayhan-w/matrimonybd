"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  Coins,
  CreditCard,
  ExternalLink,
  Eye,
  Globe,
  KeyRound,
  LogIn,
  Package,
  Palette,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { FaqEntry, SiteSettings } from "@/lib/site-settings";
import {
  BD_DIVISIONS,
  getDistrictsForDivision,
  type CountryRecord,
  type PackageRecord,
  type PartnerRecord,
  type PartnerType,
  type ProfileRecord,
} from "@/lib/types";

type AdminTab =
  | "profiles"
  | "verifications"
  | "roles"
  | "countries"
  | "partners"
  | "packages"
  | "transactions"
  | "seo"
  | "settings";

interface AdminUserItem {
  id: number;
  email: string;
  phone: string;
  role: string;
  partner_id: number | null;
  partner_name: string | null;
  partner_code: string | null;
  profile_id: number | null;
  biodata_code: string | null;
  full_name: string | null;
  interests_remaining: number;
  contacts_remaining: number;
  created_at: string;
}

interface AdminProfileItem extends ProfileRecord {
  email: string;
  phone: string;
  interests_remaining: number;
  contacts_remaining: number;
  package_name_en: string | null;
  nid_number: string | null;
  nid_image_url?: string | null;
  nid_status?: string;
  phone_verify_requested?: boolean;
  phone_to_verify?: string | null;
  review_note?: string | null;
  submitted_at?: string | null;
  selfie_submitted: boolean;
  assigned_partner_name?: string | null;
  assigned_partner_type?: string | null;
  assigned_partner_code?: string | null;
  assigned_partner_country?: string | null;
}

interface AdminStats {
  totalUsers: number;
  totalProfiles: number;
  totalBrides: number;
  totalGrooms: number;
  nidVerifiedCount: number;
  phoneVerifiedCount?: number;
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
  const router = useRouter();
  const { lang, user, authLoading, refreshSession, settings, refreshSettings } = useApp();
  const [tab, setTab] = useState<AdminTab>("profiles");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [profiles, setProfiles] = useState<AdminProfileItem[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserItem[]>([]);
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [countries, setCountries] = useState<CountryRecord[]>([]);
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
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
  const [newCountryDial, setNewCountryDial] = useState("+91");
  const [newCountryPhoneEx, setNewCountryPhoneEx] = useState("+9198XXXXXXXX");
  const [newCountryDivisions, setNewCountryDivisions] = useState("");
  const [newCountryDistricts, setNewCountryDistricts] = useState("");
  const [newCountryOrder, setNewCountryOrder] = useState(20);
  const [addingCountry, setAddingCountry] = useState(false);

  // Add partner form
  const [partnerName, setPartnerName] = useState("");
  const [partnerType, setPartnerType] = useState<PartnerType>("Branch Partner");
  const [partnerPhone, setPartnerPhone] = useState("+88017");
  const [partnerEmail, setPartnerEmail] = useState("");
  const [partnerCountry, setPartnerCountry] = useState("Bangladesh");
  const [partnerDivision, setPartnerDivision] = useState("Dhaka");
  const [partnerDistrict, setPartnerDistrict] = useState("");
  const [partnerThana, setPartnerThana] = useState("");
  const [partnerPassword, setPartnerPassword] = useState("");
  const [partnerCountryFilter, setPartnerCountryFilter] = useState("All");
  const [addingPartner, setAddingPartner] = useState(false);
  const [previewNidProfile, setPreviewNidProfile] = useState<AdminProfileItem | null>(null);

  // Roles & Account Creation state
  const [newRoleEmail, setNewRoleEmail] = useState("");
  const [newRolePhone, setNewRolePhone] = useState("+88017");
  const [newRolePass, setNewRolePass] = useState("");
  const [newRoleType, setNewRoleType] = useState<"user" | "partner" | "admin">("user");
  const [newRolePartnerId, setNewRolePartnerId] = useState<string>("");
  const [creatingRoleUser, setCreatingRoleUser] = useState(false);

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
        users?: AdminUserItem[];
        packages: PackageRecord[];
        countries: CountryRecord[];
        partners: PartnerRecord[];
        settings?: SiteSettings;
        transactions: AdminTransaction[];
      };
      setStats(data.stats);
      setProfiles(data.profiles);
      setAdminUsers(data.users || []);
      setPackages(data.packages);
      setCountries(data.countries || []);
      setPartners(data.partners || []);
      if (data.settings) setSiteSettings(data.settings);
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
            users?: AdminUserItem[];
            packages: PackageRecord[];
            countries: CountryRecord[];
            partners: PartnerRecord[];
            settings?: SiteSettings;
            transactions: AdminTransaction[];
          } | null
        ) => {
          if (!active || !data) return;
          setStats(data.stats);
          setProfiles(data.profiles);
          setAdminUsers(data.users || []);
          setPackages(data.packages);
          setCountries(data.countries || []);
          setPartners(data.partners || []);
          if (data.settings) setSiteSettings(data.settings);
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
    patch: Record<string, boolean | number | string>,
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
          dial_code: newCountryDial.trim() || "+880",
          phone_placeholder: newCountryPhoneEx.trim() || `${newCountryDial.trim()}XXXXXXXXXX`,
          divisions: newCountryDivisions,
          districts: newCountryDistricts,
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
      setNewCountryDivisions("");
      setNewCountryDistricts("");
      await reloadOverview();
      setNotice(`Added country: ${newCountryEn.trim()}`);
    } finally {
      setAddingCountry(false);
    }
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim() || !partnerPhone.trim()) return;
    setAddingPartner(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: partnerName.trim(),
          partner_type: partnerType,
          phone: partnerPhone.trim(),
          email: partnerEmail.trim(),
          country: partnerCountry,
          division: partnerDivision.trim(),
          district: partnerDistrict.trim(),
          thana: partnerThana.trim(),
          login_password: partnerPassword.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice(data.error || "Could not add partner");
        return;
      }
      setPartnerName("");
      setPartnerEmail("");
      setPartnerDivision("Dhaka");
      setPartnerDistrict("");
      setPartnerThana("");
      setPartnerPassword("");
      await reloadOverview();
      setNotice(`Added ${partnerType}: ${partnerName.trim()} (${partnerCountry})`);
    } finally {
      setAddingPartner(false);
    }
  };

  const togglePartnerActive = async (pt: PartnerRecord) => {
    setBusyId(pt.id);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/partners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pt.id, is_active: !pt.is_active }),
      });
      if (res.ok) {
        await reloadOverview();
        setNotice(`${pt.name} is now ${!pt.is_active ? "Active" : "Paused"}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const deletePartner = async (pt: PartnerRecord) => {
    setBusyId(pt.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/partners?id=${pt.id}`, { method: "DELETE" });
      if (res.ok) {
        await reloadOverview();
        setNotice(`Removed partner: ${pt.name}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleImpersonate = async (
    payload: { userId?: number; profileId?: number; partnerId?: number },
    label: string
  ) => {
    setNotice(null);
    const res = await fetch("/api/admin/impersonate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string; redirectTo?: string };
    if (!res.ok) {
      setNotice(data.error || `Could not log in as ${label}`);
      return;
    }
    await refreshSession();
    router.push(data.redirectTo || "/dashboard");
  };

  const handleUpdateUserRole = async (
    targetUserId: number,
    nextRole: "user" | "partner" | "admin",
    partnerId: number | null
  ) => {
    setBusyId(targetUserId);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetUserId, role: nextRole, partner_id: partnerId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice(data.error || "Could not update user role");
        return;
      }
      await reloadOverview();
      setNotice(`Updated user #${targetUserId} role to ${nextRole.toUpperCase()}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateRoleUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingRoleUser(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newRoleEmail.trim(),
          phone: newRolePhone.trim(),
          password: newRolePass.trim(),
          role: newRoleType,
          partner_id: newRoleType === "partner" && newRolePartnerId ? Number(newRolePartnerId) : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice(data.error || "Could not create account");
        return;
      }
      setNewRoleEmail("");
      setNewRolePass("");
      setNewRolePartnerId("");
      await reloadOverview();
      setNotice(`Created ${newRoleType.toUpperCase()} account: ${newRoleEmail.trim()}`);
    } finally {
      setCreatingRoleUser(false);
    }
  };

  const handleDeleteRoleUser = async (u: AdminUserItem) => {
    if (!confirm(`Delete account ${u.email} (${u.role})?`)) return;
    setBusyId(u.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/roles?userId=${u.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice(data.error || "Could not delete user");
        return;
      }
      await reloadOverview();
      setNotice(`Deleted account ${u.email}`);
    } finally {
      setBusyId(null);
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
    if (filterMode === "unverified") return !p.nid_verified || !p.phone_verified;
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
            {lang === "bn" ? "ম্যারিটাল বন্ড অ্যাডমিন কন্ট্রোল" : "Marital Bond Admin Dashboard"}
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
        <div className="grid grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          <KpiCard
            label={lang === "bn" ? "মোট প্রোফাইল" : "Total Biodatas"}
            value={`${stats.totalProfiles}`}
            sub={`${stats.totalBrides} Brides · ${stats.totalGrooms} Grooms`}
          />
          <KpiCard
            label={lang === "bn" ? "ভেরিফায়েড" : "Verified Status"}
            value={`${stats.nidVerifiedCount} NID`}
            sub={`${stats.phoneVerifiedCount ?? 0} Phone Verified`}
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
              id: "roles",
              label: lang === "bn" ? "রোল ও ইউজার লগইন" : "Roles & User Login",
              icon: UserCog,
            },
            {
              id: "countries",
              label: lang === "bn" ? "দেশ ম্যানেজার" : "Countries",
              icon: Globe,
            },
            {
              id: "partners",
              label: lang === "bn" ? "পার্টনার নেটওয়ার্ক" : "Partners",
              icon: Building2,
            },
            { id: "packages", label: lang === "bn" ? "প্যাকেজ ম্যানেজার" : "Packages", icon: Package },
            {
              id: "transactions",
              label: lang === "bn" ? "পেমেন্ট হিস্ট্রি" : "Transactions",
              icon: CreditCard,
            },
            {
              id: "seo",
              label: lang === "bn" ? "SEO সেটিংস" : "SEO Manager",
              icon: TrendingUp,
            },
            {
              id: "settings",
              label: lang === "bn" ? "ব্র্যান্ডিং ও সাইট সেটিংস" : "Site Branding & CMS",
              icon: Palette,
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

          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs sm:text-sm">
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
                        {p.biodata_code} · {p.gender} · {p.age}y · {p.thana ? `${p.thana}, ` : ""}
                        {p.district}, {p.country}
                      </p>
                      {p.assigned_partner_name && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          Under: {p.assigned_partner_name} ({p.assigned_partner_type})
                        </span>
                      )}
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
                              { phone_verified: !p.phone_verified },
                              `${p.phone_verified ? "Unverified" : "Verified"} Phone for ${p.full_name}`
                            )
                          }
                          title={lang === "bn" ? "ফোন নম্বর ভেরিফাই/আনভেরিফাই করুন" : "Click to verify/revoke Phone"}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                            p.phone_verified
                              ? "bg-emerald-100 border-emerald-300 text-emerald-800"
                              : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                          }`}
                        >
                          {p.phone_verified
                            ? lang === "bn"
                              ? "ফোন ✓"
                              : "Phone ✓"
                            : lang === "bn"
                              ? "ফোন ভেরিফাই"
                              : "Verify Phone"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() =>
                            void updateProfileFlag(
                              p.id,
                              {
                                nid_verified: !p.nid_verified,
                                nid_status: !p.nid_verified ? "approved" : "rejected",
                              },
                              `${!p.nid_verified ? "Verified" : "Unverified"} NID for ${p.full_name}`
                            )
                          }
                          title={lang === "bn" ? "NID ভেরিফাই/আনভেরিফাই করুন" : "Click to verify/revoke NID"}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                            p.nid_verified
                              ? "bg-emerald-100 border-emerald-300 text-emerald-800"
                              : "bg-pink-50 border-pink-200 text-[#FF4D8D] hover:bg-pink-100"
                          }`}
                        >
                          {p.nid_verified
                            ? "NID ✓"
                            : lang === "bn"
                              ? "NID ভেরিফাই"
                              : "Verify NID"}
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
                          void handleImpersonate({ profileId: p.id }, p.full_name)
                        }
                        title="Admin to User Login"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold cursor-pointer"
                      >
                        <LogIn className="w-3 h-3" />
                        Login
                      </button>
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
        </div>
      )}

      {/* TAB 2: VERIFICATION QUEUE (Phone Call + NID Card Photo) */}
      {tab === "verifications" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-pink-50/70 border border-pink-100 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5C4B5E]">
            <span>
              {lang === "bn"
                ? "এখান থেকে সরাসরি ইউজারের ফোন নম্বর (কল করে) এবং NID কার্ড যাচাই করে ভেরিফাই/অ্যাপ্রুভ করুন।"
                : "Verify user Phone numbers (via direct call) and NID card submissions directly from Admin Panel."}
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#6B5B6E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === "bn" ? "নাম, ফোন বা কোড খুঁজুন..." : "Search name, phone, code..."}
                className="w-full rounded-xl border border-pink-200 bg-white pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles
              .filter((p) => {
                const q = search.trim().toLowerCase();
                if (!q) return true;
                return (
                  p.full_name.toLowerCase().includes(q) ||
                  p.biodata_code.toLowerCase().includes(q) ||
                  p.phone.toLowerCase().includes(q) ||
                  (p.nid_number || "").toLowerCase().includes(q)
                );
              })
              .map((p) => {
              const targetPhone = p.phone_to_verify || p.phone;
              return (
                <div key={p.id} className="card-elevated rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-[#1F1622] truncate">{p.full_name}</h3>
                      <p className="text-xs text-[#6B5B6E]">
                        {p.biodata_code} · {p.division}, {p.district}
                      </p>
                      <p className="text-[11px] text-[#6B5B6E] truncate">{p.email}</p>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-pink-50 text-[#FF4D8D] shrink-0">
                      {p.gender}
                    </span>
                  </div>

                  {/* Phone Call Check Box */}
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1F1622] flex items-center gap-1.5">
                        <PhoneCall className="w-3.5 h-3.5 text-[#FF4D8D]" />
                        {targetPhone}
                      </span>
                      <a
                        href={`tel:${targetPhone.replace(/\s+/g, "")}`}
                        className="px-2.5 py-1 rounded-lg bg-[#1F1622] text-white text-[11px] font-bold hover:opacity-90"
                      >
                        Call Now
                      </a>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold ${
                          p.phone_verified ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {p.phone_verified ? "Phone Verified ✓" : "Awaiting Call Verification"}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() =>
                          void updateProfileFlag(
                            p.id,
                            { phone_verified: !p.phone_verified },
                            `${p.phone_verified ? "Revoked" : "Approved"} Phone call verification for ${p.full_name}`
                          )
                        }
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          p.phone_verified
                            ? "bg-emerald-600 text-white"
                            : "bg-white border border-amber-300 text-amber-900 hover:bg-amber-100"
                        }`}
                      >
                        {p.phone_verified ? "Verified ✓ (Revoke)" : "Approve Call ✓"}
                      </button>
                    </div>
                  </div>

                  {/* NID Card Number & Picture Box */}
                  <div className="rounded-xl bg-pink-50/50 border border-pink-100 p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1F1622]">
                        NID: {p.nid_number || "Not submitted"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.nid_verified
                            ? "bg-emerald-100 text-emerald-800"
                            : p.nid_status === "rejected"
                              ? "bg-rose-100 text-rose-700"
                              : p.nid_status === "pending"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {p.nid_verified
                          ? "Approved"
                          : p.nid_status === "pending"
                            ? "Pending Review"
                            : p.nid_status === "rejected"
                              ? "Rejected"
                              : "No Submission"}
                      </span>
                    </div>

                    {p.nid_image_url ? (
                      <button
                        type="button"
                        onClick={() => setPreviewNidProfile(p)}
                        className="w-full rounded-lg border border-pink-200 bg-white p-1.5 hover:border-[#FF4D8D] cursor-pointer group"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.nid_image_url}
                          alt={`NID Card of ${p.full_name}`}
                          className="w-full h-28 object-contain rounded"
                        />
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#FF4D8D] group-hover:underline">
                          <Eye className="w-3 h-3" />
                          Click to Zoom NID Picture
                        </span>
                      </button>
                    ) : (
                      <p className="text-[11px] text-[#6B5B6E] italic">
                        No NID card picture uploaded yet.
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() =>
                          void updateProfileFlag(
                            p.id,
                            { nid_verified: true, nid_status: "approved", review_note: "" },
                            `Approved NID for ${p.full_name}`
                          )
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          p.nid_verified
                            ? "bg-emerald-600 text-white"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                        }`}
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />
                        {p.nid_verified ? "NID Approved ✓" : "Approve NID"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() =>
                          void updateProfileFlag(
                            p.id,
                            {
                              nid_verified: false,
                              nid_status: "rejected",
                              review_note: "Please upload a clearer NID card picture.",
                            },
                            `Marked NID rejected/unverified for ${p.full_name}`
                          )
                        }
                        className="py-1.5 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject NID
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: COUNTRIES MANAGER */}
      {tab === "countries" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCountry}
            className="lg:col-span-4 card-elevated rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#FF4D8D]" />
                {lang === "bn" ? "নতুন দেশ যোগ করুন" : "Add Country & Regions"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setNewCountryEn("India");
                  setNewCountryBn("ভারত");
                  setNewCountryCode("IN");
                  setNewCountryDial("+91");
                  setNewCountryPhoneEx("+9198XXXXXXXX");
                  setNewCountryDivisions("West Bengal, Delhi, Maharashtra, Assam, Tripura, Karnataka");
                  setNewCountryDistricts("Kolkata, Howrah, Siliguri, New Delhi, Mumbai, Guwahati, Agartala, Bengaluru");
                  setNewCountryOrder(2);
                }}
                className="px-2.5 py-1 rounded-lg bg-pink-50 text-[#FF4D8D] text-[10px] font-bold hover:bg-pink-100 cursor-pointer"
              >
                + India Preset
              </button>
            </div>
            <p className="text-xs text-[#6B5B6E]">
              {lang === "bn"
                ? "দেশ যোগ করলে রেজিস্ট্রেশনে ওই দেশের ফোন কোড (যেমন +91) ও স্টেট/সিটি চলে আসবে।"
                : "Sets country dial code, phone format, and states/cities during Registration."}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={newCountryEn}
                  onChange={(e) => setNewCountryEn(e.target.value)}
                  placeholder="India"
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Name (বাংলা)
                </label>
                <input
                  type="text"
                  value={newCountryBn}
                  onChange={(e) => setNewCountryBn(e.target.value)}
                  placeholder="ভারত"
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">ISO</label>
                <input
                  type="text"
                  value={newCountryCode}
                  onChange={(e) => setNewCountryCode(e.target.value)}
                  placeholder="IN"
                  maxLength={6}
                  className="w-full rounded-xl border border-pink-200 px-2.5 py-2 text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">Dial Code</label>
                <input
                  type="text"
                  required
                  value={newCountryDial}
                  onChange={(e) => setNewCountryDial(e.target.value)}
                  placeholder="+91"
                  className="w-full rounded-xl border border-pink-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">Order</label>
                <input
                  type="number"
                  value={newCountryOrder}
                  onChange={(e) => setNewCountryOrder(Number(e.target.value))}
                  className="w-full rounded-xl border border-pink-200 px-2.5 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Phone Format Placeholder
              </label>
              <input
                type="text"
                value={newCountryPhoneEx}
                onChange={(e) => setNewCountryPhoneEx(e.target.value)}
                placeholder="+9198XXXXXXXX"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                States / Divisions (comma-separated)
              </label>
              <input
                type="text"
                value={newCountryDivisions}
                onChange={(e) => setNewCountryDivisions(e.target.value)}
                placeholder="West Bengal, Delhi, Maharashtra"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Districts / Cities (comma-separated)
              </label>
              <input
                type="text"
                value={newCountryDistricts}
                onChange={(e) => setNewCountryDistricts(e.target.value)}
                placeholder="Kolkata, Howrah, New Delhi, Mumbai"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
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

          <div className="lg:col-span-8 min-w-0 card-elevated rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
              <thead className="bg-pink-50/70 text-[#5C4B5E] border-b border-pink-100">
                <tr>
                  <th className="p-3.5 font-bold">Country (EN / বাংলা)</th>
                  <th className="p-3.5 font-bold">Dial & ISO</th>
                  <th className="p-3.5 font-bold">Regions</th>
                  <th className="p-3.5 font-bold">Status</th>
                  <th className="p-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {countries.map((c) => (
                  <tr key={c.id} className={!c.is_active ? "opacity-60 bg-slate-50" : ""}>
                    <td className="p-3.5">
                      <p className="font-bold text-[#1F1622]">{c.name_en}</p>
                      <p className="text-xs text-[#6B5B6E]">{c.name_bn}</p>
                    </td>
                    <td className="p-3.5 font-mono text-xs">
                      <span className="font-bold text-[#FF4D8D]">{c.dial_code}</span>{" "}
                      <span className="text-[#6B5B6E]">({c.code || "—"})</span>
                    </td>
                    <td className="p-3.5 text-xs text-[#5C4B5E]">
                      {c.divisions.length} States · {c.districts.length} Cities
                    </td>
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
        </div>
      )}

      {/* TAB 4: PARTNERS NETWORK */}
      {tab === "partners" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddPartner}
            className="lg:col-span-4 card-elevated rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#FF4D8D]" />
              {lang === "bn"
                ? "চ্যানেল / ডিভিশনাল / ব্রাঞ্চ পার্টনার যোগ করুন"
                : "Add Partner"}
            </h2>
            <p className="text-xs text-[#6B5B6E]">
              {lang === "bn"
                ? "নতুন ইউজার রেজিস্ট্রেশনে যে দেশ, জেলা বা থানা সিলেক্ট করবে, স্বয়ংক্রিয়ভাবে উক্ত পার্টনারের আন্ডারে পড়ে যাবে।"
                : "New signups selecting a matching Country, Division, District, or Thana auto-assign to that partner."}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Partner Type *
              </label>
              <select
                value={partnerType}
                onChange={(e) => setPartnerType(e.target.value as PartnerType)}
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
              >
                <option value="Branch Partner">Branch Partner (District / Thana)</option>
                <option value="Divisional Partner">Divisional Partner (Division / State)</option>
                <option value="Channel Partner">Channel Partner (Country-wide)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Partner / Office Name *
              </label>
              <input
                type="text"
                required
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="e.g. Mirpur Branch Partner"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={partnerPhone}
                  onChange={(e) => setPartnerPhone(e.target.value)}
                  placeholder="+88017..."
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Email (Partner Panel Login)
                </label>
                <input
                  type="email"
                  value={partnerEmail}
                  onChange={(e) => setPartnerEmail(e.target.value)}
                  placeholder="partner@..."
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Country (পার্টনার কোন দেশের) *
              </label>
              <select
                value={partnerCountry}
                onChange={(e) => {
                  const nextC = e.target.value;
                  setPartnerCountry(nextC);
                  if (nextC === "Bangladesh") {
                    setPartnerDivision("Dhaka");
                    setPartnerDistrict("");
                  } else {
                    setPartnerDivision("");
                    setPartnerDistrict("");
                  }
                }}
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white font-semibold"
              >
                {countries.map((c) => (
                  <option key={c.id} value={c.name_en}>
                    {c.name_en} ({c.name_bn})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Division / State
                </label>
                {partnerCountry === "Bangladesh" ? (
                  <select
                    value={partnerDivision}
                    onChange={(e) => {
                      setPartnerDivision(e.target.value);
                      setPartnerDistrict("");
                    }}
                    className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">All Divisions (National)</option>
                    {BD_DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={partnerDivision}
                    onChange={(e) => setPartnerDivision(e.target.value)}
                    placeholder="e.g. West Bengal"
                    className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  District / City
                </label>
                {partnerCountry === "Bangladesh" && partnerDivision ? (
                  <select
                    value={partnerDistrict}
                    onChange={(e) => setPartnerDistrict(e.target.value)}
                    className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Whole {partnerDivision} Division</option>
                    {getDistrictsForDivision(partnerDivision).map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={partnerDistrict}
                    onChange={(e) => setPartnerDistrict(e.target.value)}
                    placeholder="e.g. Dhaka / Kolkata"
                    className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
                  />
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Thana / Area (comma-separated, optional)
              </label>
              <input
                type="text"
                value={partnerThana}
                onChange={(e) => setPartnerThana(e.target.value)}
                placeholder="e.g. Mirpur, Mohammadpur, Savar"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Partner Panel Password (default: partner1234)
              </label>
              <input
                type="text"
                value={partnerPassword}
                onChange={(e) => setPartnerPassword(e.target.value)}
                placeholder="Min 6 chars for /partner login"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={addingPartner}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-white brand-gradient flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {addingPartner
                ? "Adding..."
                : lang === "bn"
                  ? "পার্টনার যোগ করুন"
                  : "Add Partner"}
            </button>
          </form>

          <div className="lg:col-span-8 min-w-0 space-y-3">
            <div className="card-elevated rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <Globe className="w-4 h-4 text-[#FF4D8D]" />
                <span className="font-bold text-[#1F1622]">Filter by Country:</span>
                <select
                  value={partnerCountryFilter}
                  onChange={(e) => setPartnerCountryFilter(e.target.value)}
                  className="rounded-xl border border-pink-200 bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="All">All Countries ({partners.length})</option>
                  {Array.from(new Set(partners.map((p) => p.country))).map((cty) => (
                    <option key={cty} value={cty}>
                      {cty} ({partners.filter((p) => p.country === cty).length})
                    </option>
                  ))}
                </select>
              </div>
              <Link
                href="/partner"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Partner Panel (/partner)
              </Link>
            </div>

            <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
              <thead className="bg-pink-50/70 text-[#5C4B5E] border-b border-pink-100">
                <tr>
                  <th className="p-3.5 font-bold">Partner & Login</th>
                  <th className="p-3.5 font-bold">Country & Territory</th>
                  <th className="p-3.5 font-bold">Members</th>
                  <th className="p-3.5 font-bold">Status</th>
                  <th className="p-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-100">
                {partners
                  .filter(
                    (pt) => partnerCountryFilter === "All" || pt.country === partnerCountryFilter
                  )
                  .map((pt) => (
                  <tr key={pt.id} className={!pt.is_active ? "opacity-60 bg-slate-50" : ""}>
                    <td className="p-3.5">
                      <p className="font-bold text-[#1F1622]">{pt.name}</p>
                      <p className="text-xs text-[#6B5B6E]">
                        <span className="font-mono font-bold text-[#FF4D8D]">
                          {pt.partner_code}
                        </span>{" "}
                        · {pt.partner_type}
                      </p>
                      <p className="text-[11px] text-[#6B5B6E]">
                        {pt.phone} {pt.email ? `· ${pt.email}` : ""}
                      </p>
                      {pt.has_login && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          <KeyRound className="w-3 h-3" />
                          /partner Login Active
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-xs text-[#4A3B4D]">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pink-50 border border-pink-200 text-[#1F1622] font-bold mb-1">
                        <Globe className="w-3 h-3 text-[#FF4D8D]" />
                        {pt.country}
                      </span>
                      <p className="text-[#6B5B6E]">
                        {[pt.division, pt.district, pt.thana].filter(Boolean).join(" → ") ||
                          "All Regions (Country-wide)"}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                        {pt.assigned_count ?? 0} Users
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          pt.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {pt.is_active ? "Active" : "Paused"}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {pt.has_login && (
                        <button
                          type="button"
                          disabled={busyId === pt.id}
                          onClick={() =>
                            void handleImpersonate({ partnerId: pt.id }, pt.name)
                          }
                          title="Login to this Partner Panel"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold cursor-pointer"
                        >
                          <LogIn className="w-3 h-3" />
                          Login
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === pt.id}
                        onClick={() => void togglePartnerActive(pt)}
                        className="px-3 py-1.5 rounded-lg bg-pink-50 text-[#FF4D8D] hover:bg-pink-100 text-[11px] font-bold cursor-pointer"
                      >
                        {pt.is_active ? "Pause" : "Activate"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === pt.id}
                        onClick={() => void deletePartner(pt)}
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
          </div>
        </div>
      )}

      {/* TAB 5: PACKAGES MANAGER */}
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

      {/* TAB 6: TRANSACTIONS */}
      {tab === "transactions" && (
        <div className="card-elevated rounded-2xl overflow-hidden">
          {transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6B5B6E]">
              No package purchases recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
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
            </div>
          )}
        </div>
      )}

      {/* TAB: ROLES & ADMIN-TO-USER LOGIN */}
      {tab === "roles" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateRoleUser}
            className="lg:col-span-4 card-elevated rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-bold text-base text-[#1F1622] flex items-center gap-2">
              <UserCog className="w-5 h-5 text-[#FF4D8D]" />
              {lang === "bn" ? "নতুন রোল / অ্যাকাউন্ট তৈরি" : "Create Account & Role"}
            </h2>
            <p className="text-xs text-[#6B5B6E]">
              {lang === "bn"
                ? "এখান থেকে নতুন Admin, Partner বা User অ্যাকাউন্ট তৈরি এবং যেকোনো অ্যাকাউন্টে সরাসরি লগইন করতে পারবেন।"
                : "Create new Admin, Partner, or User logins, change any member's role, or log in directly as any user."}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">Role *</label>
              <select
                value={newRoleType}
                onChange={(e) =>
                  setNewRoleType(e.target.value as "user" | "partner" | "admin")
                }
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white font-semibold"
              >
                <option value="user">User (Customer)</option>
                <option value="partner">Partner (Regional Coordinator)</option>
                <option value="admin">Admin (Full Control)</option>
              </select>
            </div>
            {newRoleType === "partner" && (
              <div>
                <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                  Link Partner Office
                </label>
                <select
                  value={newRolePartnerId}
                  onChange={(e) => setNewRolePartnerId(e.target.value)}
                  className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select Partner...</option>
                  {partners.map((pt) => (
                    <option key={pt.id} value={String(pt.id)}>
                      {pt.name} ({pt.country})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">Email *</label>
              <input
                type="email"
                required
                value={newRoleEmail}
                onChange={(e) => setNewRoleEmail(e.target.value)}
                placeholder="staff@matrimonybd.example"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">Phone *</label>
              <input
                type="tel"
                required
                value={newRolePhone}
                onChange={(e) => setNewRolePhone(e.target.value)}
                placeholder="+88017..."
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
                Password (min 6) *
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={newRolePass}
                onChange={(e) => setNewRolePass(e.target.value)}
                placeholder="Min 6 chars"
                className="w-full rounded-xl border border-pink-200 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={creatingRoleUser}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-white brand-gradient flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {creatingRoleUser ? "Creating..." : "Create Account"}
            </button>
          </form>

          <div className="lg:col-span-8 min-w-0 card-elevated rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-pink-100 flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#1F1622]">
                All Accounts & Roles ({adminUsers.length})
              </h3>
              <span className="text-[11px] text-[#6B5B6E]">
                Click <strong>Login as User</strong> to inspect any User/Partner dashboard live
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
                <thead className="bg-pink-50/70 text-[#5C4B5E] border-b border-pink-100">
                  <tr>
                    <th className="p-3.5 font-bold">Account</th>
                    <th className="p-3.5 font-bold">Role & Assignment</th>
                    <th className="p-3.5 font-bold text-right">Admin to User Login</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-100">
                  {adminUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3.5">
                        <p className="font-bold text-[#1F1622]">
                          {u.full_name || u.partner_name || u.email}
                        </p>
                        <p className="text-xs text-[#6B5B6E]">{u.email}</p>
                        <p className="text-[11px] text-[#6B5B6E]">
                          {u.phone} {u.biodata_code ? `· ${u.biodata_code}` : ""}
                        </p>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={u.role}
                            disabled={busyId === u.id || u.id === user?.id}
                            onChange={(e) =>
                              void handleUpdateUserRole(
                                u.id,
                                e.target.value as "user" | "partner" | "admin",
                                u.partner_id
                              )
                            }
                            className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                              u.role === "admin"
                                ? "bg-[#1F1622] text-white border-[#1F1622]"
                                : u.role === "partner"
                                  ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                                  : "bg-pink-50 text-[#1F1622] border-pink-200"
                            }`}
                          >
                            <option value="user" className="bg-white text-[#1F1622]">
                              user
                            </option>
                            <option value="partner" className="bg-white text-[#1F1622]">
                              partner
                            </option>
                            <option value="admin" className="bg-white text-[#1F1622]">
                              admin
                            </option>
                          </select>
                          {u.role === "partner" && (
                            <select
                              value={u.partner_id ? String(u.partner_id) : ""}
                              disabled={busyId === u.id}
                              onChange={(e) =>
                                void handleUpdateUserRole(
                                  u.id,
                                  "partner",
                                  e.target.value ? Number(e.target.value) : null
                                )
                              }
                              className="rounded-lg border border-indigo-200 bg-white px-2 py-1 text-[11px] max-w-[180px]"
                            >
                              <option value="">Assign Partner...</option>
                              {partners.map((pt) => (
                                <option key={pt.id} value={String(pt.id)}>
                                  {pt.partner_code} ({pt.country})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                        {u.id !== user?.id ? (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() =>
                              void handleImpersonate({ userId: u.id }, u.email)
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-[11px] font-bold cursor-pointer"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            Login as {u.role === "partner" ? "Partner" : u.role === "admin" ? "Admin" : "User"}
                          </button>
                        ) : (
                          <span className="text-[11px] font-bold text-emerald-700 px-2">
                            Current Session
                          </span>
                        )}
                        {u.id !== user?.id && (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => void handleDeleteRoleUser(u)}
                            className="inline-flex items-center px-2 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SEO MANAGER */}
      {tab === "seo" && (
        <SeoSettingsEditor
          key={`seo-${JSON.stringify(siteSettings || settings)}`}
          initialSettings={siteSettings || settings}
          lang={lang}
          onSaved={async (msg) => {
            await Promise.all([refreshSettings(), reloadOverview()]);
            setNotice(msg);
          }}
          onError={(msg) => setNotice(msg)}
        />
      )}

      {/* TAB 7: SITE BRANDING & CMS */}
      {tab === "settings" && (
        <SiteSettingsEditor
          key={JSON.stringify(siteSettings || settings)}
          initialSettings={siteSettings || settings}
          lang={lang}
          onSaved={async (msg) => {
            await Promise.all([refreshSettings(), reloadOverview()]);
            setNotice(msg);
          }}
          onError={(msg) => setNotice(msg)}
        />
      )}

      {/* NID Card Image Inspection Lightbox */}
      {previewNidProfile && previewNidProfile.nid_image_url && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-pink-100 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-[#1F1622]">
                  NID Inspection — {previewNidProfile.full_name} ({previewNidProfile.biodata_code})
                </h3>
                <p className="text-xs text-[#6B5B6E]">
                  NID Number: <strong>{previewNidProfile.nid_number || "—"}</strong> · Phone:{" "}
                  {previewNidProfile.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewNidProfile(null)}
                className="p-1.5 rounded-lg bg-pink-50 text-[#1F1622] hover:bg-pink-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-pink-100 p-2 max-h-[60vh] overflow-auto flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewNidProfile.nid_image_url}
                alt={`NID Card of ${previewNidProfile.full_name}`}
                className="max-w-full max-h-[55vh] object-contain rounded-xl"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  await updateProfileFlag(
                    previewNidProfile.id,
                    {
                      nid_verified: false,
                      nid_status: "rejected",
                      review_note: "Please upload a clearer NID card picture.",
                    },
                    `Rejected NID for ${previewNidProfile.full_name}`
                  );
                  setPreviewNidProfile(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-pointer"
              >
                Reject NID
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateProfileFlag(
                    previewNidProfile.id,
                    { nid_verified: true, nid_status: "approved", review_note: "" },
                    `Approved NID for ${previewNidProfile.full_name}`
                  );
                  setPreviewNidProfile(null);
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

const COLOR_PRESETS = [
  { label: "Rose Pink (Default)", primary: "#FF4D8D", dark: "#E63977" },
  { label: "Royal Crimson", primary: "#E11D48", dark: "#9F1239" },
  { label: "Emerald Green", primary: "#10B981", dark: "#047857" },
  { label: "Deep Violet", primary: "#8B5CF6", dark: "#6D28D9" },
  { label: "Ocean Blue", primary: "#2563EB", dark: "#1D4ED8" },
];

function SiteSettingsEditor({
  initialSettings,
  lang,
  onSaved,
  onError,
}: {
  initialSettings: SiteSettings;
  lang: "en" | "bn";
  onSaved: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}) {
  const [form, setForm] = useState<SiteSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const updateField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      onError(
        lang === "bn"
          ? "লোগো ফাইলটি ১.৫ MB এর কম হতে হবে।"
          : "Logo image must be under 1.5 MB (or paste an image URL)."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateField("logo_url", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateFaq = (index: number, patch: Partial<FaqEntry>) => {
    setForm((prev) => ({
      ...prev,
      faqs: prev.faqs.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    }));
  };

  const addFaq = () => {
    setForm((prev) => ({
      ...prev,
      faqs: [
        ...prev.faqs,
        {
          q_en: "New question?",
          a_en: "Answer in English.",
          q_bn: "নতুন প্রশ্ন?",
          a_bn: "বাংলায় উত্তর।",
        },
      ],
    }));
  };

  const removeFaq = (index: number) => {
    setForm((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        onError(data.error || "Failed to save site settings");
        return;
      }
      await onSaved(
        lang === "bn"
          ? "সাইটের লোগো, নাম, রঙ ও তথ্য সফলভাবে সেভ হয়েছে!"
          : "Site branding, logo, colors, and content updated!"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      if (!res.ok) {
        onError("Failed to reset settings");
        return;
      }
      await onSaved(
        lang === "bn" ? "ডিফল্ট ব্র্যান্ডিং ফিরিয়ে আনা হয়েছে।" : "Restored default branding & content."
      );
    } finally {
      setResetting(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm text-[#1F1622] focus:outline-none focus:border-[#FF4D8D]";
  const labelCls = "block text-xs font-semibold text-[#5C4B5E] mb-1";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Action Bar */}
      <div className="card-elevated rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1F1622]">
            {lang === "bn"
              ? "সম্পূর্ণ সাইট কাস্টমাইজেশন (CMS)"
              : "Full Site Branding & Content Control"}
          </h2>
          <p className="text-xs text-[#6B5B6E]">
            {lang === "bn"
              ? "এখান থেকে লোগো, সাইটের নাম, ট্যাগলাইন, রঙ, হোমপেজ লেখা, অফিস ঠিকানা ও FAQ পরিবর্তন করুন।"
              : "Change the logo, website name, taglines, theme colors, homepage hero, office contact, and FAQs live."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={resetting || saving}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-pink-200 bg-white text-[#5C4B5E] hover:bg-pink-50 cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetting ? "Resetting..." : lang === "bn" ? "ডিফল্ট রিসেট" : "Reset Default"}
          </button>
          <button
            type="submit"
            disabled={saving || resetting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white brand-gradient cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {saving
              ? lang === "bn"
                ? "সেভ হচ্ছে..."
                : "Saving..."
              : lang === "bn"
              ? "সব পরিবর্তন সেভ করুন"
              : "Save All Changes"}
          </button>
        </div>
      </div>

      {/* 1. Brand Identity, Logo & Theme Colors */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6 space-y-5">
        <h3 className="text-sm sm:text-base font-extrabold text-[#1F1622] border-b border-pink-100 pb-2.5">
          {lang === "bn"
            ? "১. লোগো, সাইটের নাম ও থিম কালার"
            : "1. Logo, Brand Name & Theme Colors"}
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Logo upload + preview */}
          <div className="rounded-xl border border-pink-100 bg-pink-50/40 p-4 space-y-3">
            <label className={labelCls}>
              {lang === "bn" ? "সাইট লোগো প্রিভিউ ও আপলোড" : "Logo Preview & Upload"}
            </label>
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center border border-pink-200 bg-white overflow-hidden shrink-0"
                style={
                  !form.logo_url
                    ? {
                        background: `linear-gradient(135deg, ${form.primary_color}, ${form.primary_dark_color})`,
                      }
                    : undefined
                }
              >
                {form.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.logo_url}
                    alt="Brand logo preview"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Sparkles className="w-5 h-5 text-white" />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-pink-200 bg-white text-[#1F1622] hover:border-[#FF4D8D] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#FF4D8D]" />
                  {lang === "bn" ? "লোগো আপলোড" : "Upload Logo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoFile}
                    className="hidden"
                  />
                </label>
                {form.logo_url && (
                  <button
                    type="button"
                    onClick={() => updateField("logo_url", "")}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 cursor-pointer"
                  >
                    {lang === "bn" ? "মুছুন" : "Clear"}
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className={labelCls}>
                {lang === "bn" ? "অথবা লোগো ইমেজ URL দিন" : "Or paste Logo Image URL"}
              </label>
              <input
                type="text"
                value={form.logo_url}
                onChange={(e) => updateField("logo_url", e.target.value)}
                placeholder="https://... or /logo.jpg or upload image (<1.5MB)"
                className={inputCls}
              />
            </div>
          </div>

          {/* Brand Name & Tagline */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Brand Name (English)</label>
              <input
                type="text"
                value={form.brand_name_en}
                onChange={(e) => updateField("brand_name_en", e.target.value)}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Brand Name (বাংলা)</label>
              <input
                type="text"
                value={form.brand_name_bn}
                onChange={(e) => updateField("brand_name_bn", e.target.value)}
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className={labelCls}>Tagline (English)</label>
              <input
                type="text"
                value={form.brand_tagline_en}
                onChange={(e) => updateField("brand_tagline_en", e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tagline (বাংলা)</label>
              <input
                type="text"
                value={form.brand_tagline_bn}
                onChange={(e) => updateField("brand_tagline_bn", e.target.value)}
                className={inputCls}
              />
            </div>

            {/* Color pickers + Presets */}
            <div className="sm:col-span-2 pt-2 border-t border-pink-100 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Primary Theme Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.primary_color}
                      onChange={(e) => updateField("primary_color", e.target.value)}
                      className="w-10 h-10 rounded-lg border border-pink-200 cursor-pointer bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={form.primary_color}
                      onChange={(e) => updateField("primary_color", e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Gradient / Dark Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.primary_dark_color}
                      onChange={(e) => updateField("primary_dark_color", e.target.value)}
                      className="w-10 h-10 rounded-lg border border-pink-200 cursor-pointer bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={form.primary_dark_color}
                      onChange={(e) => updateField("primary_dark_color", e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-[#6B5B6E]">Quick Presets:</span>
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      updateField("primary_color", preset.primary);
                      updateField("primary_dark_color", preset.dark);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-pink-200 bg-white text-[11px] font-semibold text-[#4A3B4D] hover:border-[#FF4D8D] cursor-pointer"
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ background: preset.primary }}
                    />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Homepage Hero & Stats */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6 space-y-5">
        <h3 className="text-sm sm:text-base font-extrabold text-[#1F1622] border-b border-pink-100 pb-2.5">
          {lang === "bn" ? "২. হোমপেজ হিরো টেক্সট ও পরিসংখ্যান" : "2. Homepage Hero & Trust Stats"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Hero Badge (EN)</label>
            <input
              type="text"
              value={form.hero_badge_en}
              onChange={(e) => updateField("hero_badge_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Badge (BN)</label>
            <input
              type="text"
              value={form.hero_badge_bn}
              onChange={(e) => updateField("hero_badge_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Hero Title Prefix (EN)</label>
            <input
              type="text"
              value={form.hero_title_prefix_en}
              onChange={(e) => updateField("hero_title_prefix_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Title Prefix (BN)</label>
            <input
              type="text"
              value={form.hero_title_prefix_bn}
              onChange={(e) => updateField("hero_title_prefix_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Hero Title Highlighted Words (EN)</label>
            <input
              type="text"
              value={form.hero_title_highlight_en}
              onChange={(e) => updateField("hero_title_highlight_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Title Highlighted Words (BN)</label>
            <input
              type="text"
              value={form.hero_title_highlight_bn}
              onChange={(e) => updateField("hero_title_highlight_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Hero Title Suffix (EN)</label>
            <input
              type="text"
              value={form.hero_title_suffix_en}
              onChange={(e) => updateField("hero_title_suffix_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Title Suffix (BN)</label>
            <input
              type="text"
              value={form.hero_title_suffix_bn}
              onChange={(e) => updateField("hero_title_suffix_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Hero Subtitle (EN)</label>
            <textarea
              rows={2}
              value={form.hero_subtitle_en}
              onChange={(e) => updateField("hero_subtitle_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Subtitle (BN)</label>
            <textarea
              rows={2}
              value={form.hero_subtitle_bn}
              onChange={(e) => updateField("hero_subtitle_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Primary CTA Button (EN)</label>
            <input
              type="text"
              value={form.hero_cta_create_en}
              onChange={(e) => updateField("hero_cta_create_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Primary CTA Button (BN)</label>
            <input
              type="text"
              value={form.hero_cta_create_bn}
              onChange={(e) => updateField("hero_cta_create_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Secondary CTA Button (EN)</label>
            <input
              type="text"
              value={form.hero_cta_browse_en}
              onChange={(e) => updateField("hero_cta_browse_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Secondary CTA Button (BN)</label>
            <input
              type="text"
              value={form.hero_cta_browse_bn}
              onChange={(e) => updateField("hero_cta_browse_bn", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {/* 3 Trust Stat Chips */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-pink-100">
          <div className="rounded-xl border border-pink-100 p-3 space-y-2 bg-pink-50/30">
            <label className={labelCls}>Stat Chip 1 Title</label>
            <input
              type="text"
              value={form.stat_1_title}
              onChange={(e) => updateField("stat_1_title", e.target.value)}
              className={inputCls}
            />
            <label className={labelCls}>Subtitle (EN)</label>
            <input
              type="text"
              value={form.stat_1_sub_en}
              onChange={(e) => updateField("stat_1_sub_en", e.target.value)}
              className={inputCls}
            />
            <label className={labelCls}>Subtitle (BN)</label>
            <input
              type="text"
              value={form.stat_1_sub_bn}
              onChange={(e) => updateField("stat_1_sub_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="rounded-xl border border-pink-100 p-3 space-y-2 bg-pink-50/30">
            <label className={labelCls}>Stat Chip 2 Title</label>
            <input
              type="text"
              value={form.stat_2_title}
              onChange={(e) => updateField("stat_2_title", e.target.value)}
              className={inputCls}
            />
            <label className={labelCls}>Subtitle (EN)</label>
            <input
              type="text"
              value={form.stat_2_sub_en}
              onChange={(e) => updateField("stat_2_sub_en", e.target.value)}
              className={inputCls}
            />
            <label className={labelCls}>Subtitle (BN)</label>
            <input
              type="text"
              value={form.stat_2_sub_bn}
              onChange={(e) => updateField("stat_2_sub_bn", e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="rounded-xl border border-pink-100 p-3 space-y-2 bg-pink-50/30">
            <label className={labelCls}>Stat Chip 3 Title</label>
            <input
              type="text"
              value={form.stat_3_title}
              onChange={(e) => updateField("stat_3_title", e.target.value)}
              className={inputCls}
            />
            <label className={labelCls}>Subtitle (EN)</label>
            <input
              type="text"
              value={form.stat_3_sub_en}
              onChange={(e) => updateField("stat_3_sub_en", e.target.value)}
              className={inputCls}
            />
            <label className={labelCls}>Subtitle (BN)</label>
            <input
              type="text"
              value={form.stat_3_sub_bn}
              onChange={(e) => updateField("stat_3_sub_bn", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* 3. Office Contact, Footer & Social Links */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm sm:text-base font-extrabold text-[#1F1622] border-b border-pink-100 pb-2.5">
          {lang === "bn"
            ? "৩. অফিস ঠিকানা, হেল্পলাইন, ফুটার ও সোশ্যাল লিংক"
            : "3. Office Contact, Footer & Social Links"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Footer About Text (EN)</label>
            <textarea
              rows={2}
              value={form.footer_about_en}
              onChange={(e) => updateField("footer_about_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Footer About Text (BN)</label>
            <textarea
              rows={2}
              value={form.footer_about_bn}
              onChange={(e) => updateField("footer_about_bn", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Office Address (EN)</label>
            <input
              type="text"
              value={form.office_address_en}
              onChange={(e) => updateField("office_address_en", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Office Address (BN)</label>
            <input
              type="text"
              value={form.office_address_bn}
              onChange={(e) => updateField("office_address_bn", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Helpline Phone</label>
            <input
              type="text"
              value={form.helpline}
              onChange={(e) => updateField("helpline", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Support Email</label>
            <input
              type="email"
              value={form.support_email}
              onChange={(e) => updateField("support_email", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Copyright Text</label>
            <input
              type="text"
              value={form.copyright_text}
              onChange={(e) => updateField("copyright_text", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Facebook Page URL (optional)</label>
            <input
              type="url"
              value={form.facebook_url}
              onChange={(e) => updateField("facebook_url", e.target.value)}
              placeholder="https://facebook.com/..."
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>YouTube Channel URL (optional)</label>
            <input
              type="url"
              value={form.youtube_url}
              onChange={(e) => updateField("youtube_url", e.target.value)}
              placeholder="https://youtube.com/..."
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Instagram URL (optional)</label>
            <input
              type="url"
              value={form.instagram_url}
              onChange={(e) => updateField("instagram_url", e.target.value)}
              placeholder="https://instagram.com/..."
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* 4. FAQ Manager */}
      <div className="card-elevated rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-100 pb-2.5">
          <h3 className="text-sm sm:text-base font-extrabold text-[#1F1622]">
            {lang === "bn" ? "৪. সাধারণ প্রশ্নাবলি (FAQ)" : "4. FAQ Items"} ({form.faqs.length})
          </h3>
          <button
            type="button"
            onClick={addFaq}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-pink-200 bg-white text-[#FF4D8D] hover:bg-pink-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === "bn" ? "নতুন FAQ যোগ করুন" : "Add FAQ"}
          </button>
        </div>

        <div className="space-y-4">
          {form.faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-pink-100 bg-pink-50/30 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#FF4D8D]">FAQ #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeFaq(idx)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-red-600 bg-red-50 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  {lang === "bn" ? "মুছুন" : "Remove"}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Question (EN)</label>
                  <input
                    type="text"
                    value={faq.q_en}
                    onChange={(e) => updateFaq(idx, { q_en: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Question (BN)</label>
                  <input
                    type="text"
                    value={faq.q_bn}
                    onChange={(e) => updateFaq(idx, { q_bn: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Answer (EN)</label>
                  <textarea
                    rows={2}
                    value={faq.a_en}
                    onChange={(e) => updateFaq(idx, { a_en: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Answer (BN)</label>
                  <textarea
                    rows={2}
                    value={faq.a_bn}
                    onChange={(e) => updateFaq(idx, { a_bn: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Save Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || resetting}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white brand-gradient cursor-pointer disabled:opacity-60"
        >
          <CheckCircle2 className="w-4 h-4" />
          {saving
            ? lang === "bn"
              ? "সেভ হচ্ছে..."
              : "Saving Changes..."
            : lang === "bn"
            ? "সব পরিবর্তন সেভ করুন"
            : "Save All Site Settings"}
        </button>
      </div>
    </form>
  );
}

function SeoSettingsEditor({
  initialSettings,
  lang,
  onSaved,
  onError,
}: {
  initialSettings: SiteSettings;
  lang: "en" | "bn";
  onSaved: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}) {
  const [seoTitle, setSeoTitle] = useState(initialSettings.seo_title || "");
  const [seoDesc, setSeoDesc] = useState(initialSettings.seo_description || "");
  const [seoKeywords, setSeoKeywords] = useState(initialSettings.seo_keywords || "");
  const [seoCanonical, setSeoCanonical] = useState(initialSettings.seo_canonical_url || "");
  const [seoOgImage, setSeoOgImage] = useState(initialSettings.seo_og_image || "");
  const [seoGoogleCode, setSeoGoogleCode] = useState(
    initialSettings.seo_google_verification || ""
  );
  const [seoRobots, setSeoRobots] = useState(initialSettings.seo_robots_index || "index,follow");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seo_title: seoTitle,
          seo_description: seoDesc,
          seo_keywords: seoKeywords,
          seo_canonical_url: seoCanonical,
          seo_og_image: seoOgImage,
          seo_google_verification: seoGoogleCode,
          seo_robots_index: seoRobots,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onError(data.error || "Failed to save SEO settings");
        return;
      }
      await onSaved(
        lang === "bn"
          ? "SEO মেটা টাইটেল, ডেসক্রিপশন, কীওয়ার্ড ও সাইটম্যাপ সেটিংস সেভ হয়েছে!"
          : "SEO Title, Description, Keywords & Indexing settings updated!"
      );
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-pink-200 bg-white px-3 py-2 text-sm text-[#1F1622] focus:outline-none focus:border-[#FF4D8D]";
  const labelCls = "block text-xs font-semibold text-[#5C4B5E] mb-1";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="card-elevated rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1F1622] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#FF4D8D]" />
            {lang === "bn"
              ? "সার্চ ইঞ্জিন অপটিমাইজেশন (SEO) ম্যানেজার"
              : "Search Engine Optimization (SEO) Manager"}
          </h2>
          <p className="text-xs text-[#6B5B6E]">
            {lang === "bn"
              ? "গুগল সার্চ, ফেসবুক শেয়ার (OpenGraph), robots.txt ও sitemap.xml এখান থেকে নিয়ন্ত্রণ করুন।"
              : "Control live Google Search meta tags, OpenGraph social preview, robots.txt, and sitemap.xml."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pink-50 text-[#FF4D8D] text-xs font-bold hover:bg-pink-100"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            sitemap.xml
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pink-50 text-[#FF4D8D] text-xs font-bold hover:bg-pink-100"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            robots.txt
          </a>
        </div>
      </div>

      {/* Live Google Snippet Preview */}
      <div className="card-elevated rounded-2xl p-5 bg-white space-y-1.5 border border-slate-200">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B5B6E] mb-2">
          Live Google Search Result Preview
        </p>
        <p className="text-xs text-emerald-700 truncate">
          {seoCanonical || "https://matrimonybd.vercel.app"}
        </p>
        <h3 className="text-lg font-semibold text-blue-700 leading-snug">
          {seoTitle || "Marital Bond — Verified Matchmaking"}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
          {seoDesc || "Verified Bangladeshi matrimonial platform."}
        </p>
      </div>

      <div className="card-elevated rounded-2xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className={labelCls}>
            Meta Title (Recommended 50-65 chars) — Current: {seoTitle.length}
          </label>
          <input
            type="text"
            required
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="md:col-span-2">
          <label className={labelCls}>
            Meta Description (Recommended 120-160 chars) — Current: {seoDesc.length}
          </label>
          <textarea
            rows={3}
            required
            value={seoDesc}
            onChange={(e) => setSeoDesc(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="md:col-span-2">
          <label className={labelCls}>Meta Keywords (comma-separated)</label>
          <input
            type="text"
            value={seoKeywords}
            onChange={(e) => setSeoKeywords(e.target.value)}
            placeholder="MatrimonyBD, Bangladesh matrimony, verified biodata..."
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Canonical Base URL</label>
          <input
            type="url"
            value={seoCanonical}
            onChange={(e) => setSeoCanonical(e.target.value)}
            placeholder="https://matrimonybd.vercel.app"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Search Engine Indexing (robots.txt & meta)</label>
          <select
            value={seoRobots}
            onChange={(e) => setSeoRobots(e.target.value)}
            className={inputCls}
          >
            <option value="index,follow">Allow Google Indexing (index, follow)</option>
            <option value="noindex,nofollow">Hide from Search Engines (noindex, nofollow)</option>
          </select>
        </div>

        <div>
          <label className={labelCls}>OpenGraph / Social Share Image URL (https://...)</label>
          <input
            type="url"
            value={seoOgImage}
            onChange={(e) => setSeoOgImage(e.target.value)}
            placeholder="https://example.com/og-banner.jpg"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Google Search Console Verification Code</label>
          <input
            type="text"
            value={seoGoogleCode}
            onChange={(e) => setSeoGoogleCode(e.target.value)}
            placeholder="google-site-verification content token"
            className={inputCls}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white brand-gradient cursor-pointer disabled:opacity-60"
        >
          <CheckCircle2 className="w-4 h-4" />
          {saving ? "Saving SEO..." : lang === "bn" ? "SEO সেটিংস সেভ করুন" : "Save SEO Settings"}
        </button>
      </div>
    </form>
  );
}
