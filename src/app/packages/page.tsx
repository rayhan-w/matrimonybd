"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CreditCard, ShieldCheck, Smartphone, Sparkles, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { PackageRecord } from "@/lib/types";

function PackagesContent() {
  const { lang, t, user, refreshSession } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselect = searchParams.get("select");

  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [selectedPkg, setSelectedPkg] = useState<PackageRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"bKash" | "Nagad" | "Card">("bKash");
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<{ trxId: string; pkgName: string } | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/packages");
      if (res.ok) {
        const data = (await res.json()) as { packages: PackageRecord[] };
        setPackages(data.packages);
        if (preselect) {
          const found = data.packages.find((p) => p.slug === preselect);
          if (found) setSelectedPkg(found);
        }
      }
    }
    void load();
  }, [preselect]);

  const handleConfirmPurchase = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }
    if (!selectedPkg) return;
    setPaying(true);
    try {
      const res = await fetch("/api/packages/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: selectedPkg.id, paymentMethod }),
      });
      if (res.ok) {
        const data = (await res.json()) as { trxId: string };
        await refreshSession();
        setReceipt({
          trxId: data.trxId,
          pkgName: lang === "bn" ? selectedPkg.name_bn : selectedPkg.name_en,
        });
        setSelectedPkg(null);
      }
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-pink-50 border border-pink-200 text-xs font-bold text-[#FF4D8D]">
          <Sparkles className="w-3.5 h-3.5" />
          {lang === "bn" ? "সহজ বিকাশ / নগদ / কার্ড পেমেন্ট" : "bKash · Nagad · Card Ready"}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1F1622]">
          {t.packagesSection.title}
        </h1>
        <p className="text-sm sm:text-base text-[#6B5B6E]">{t.packagesSection.subtitle}</p>
      </div>

      {user && (
        <div className="rounded-2xl bg-white border border-pink-200 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm">
            <span className="text-[#6B5B6E]">
              {lang === "bn" ? "আপনার বর্তমান ব্যালেন্স:" : "Your Current Balance:"}
            </span>{" "}
            <strong className="text-[#1F1622]">
              {user.interests_remaining} {t.packagesSection.interests} · {user.contacts_remaining}{" "}
              {t.packagesSection.contacts}
            </strong>
            {user.package_name_en && (
              <span className="ml-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                {lang === "bn" ? user.package_name_bn : user.package_name_en}
              </span>
            )}
          </div>
          <Link href="/dashboard" className="text-xs font-bold text-[#FF4D8D] hover:underline">
            {t.nav.dashboard} →
          </Link>
        </div>
      )}

      {receipt && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-bold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              {lang === "bn"
                ? `${receipt.pkgName} সফলভাবে অ্যাক্টিভ হয়েছে!`
                : `${receipt.pkgName} activated successfully!`}
            </p>
            <p className="text-xs text-emerald-800">
              Transaction ID: <strong>{receipt.trxId}</strong>
            </p>
          </div>
          <Link
            href="/profiles"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold text-center"
          >
            {t.nav.browse}
          </Link>
        </div>
      )}

      {/* 5 Package Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 items-stretch">
        {packages.map((pkg) => {
          const features = lang === "bn" ? pkg.features_bn : pkg.features_en;
          return (
            <div
              key={pkg.id}
              className={`rounded-3xl p-6 flex flex-col justify-between transition-all ${
                pkg.is_popular
                  ? "bg-[#1F1622] text-white shadow-2xl ring-2 ring-[#FF4D8D] xl:-translate-y-2"
                  : "card-elevated text-[#1F1622]"
              }`}
            >
              <div>
                <span
                  className={`inline-block text-[11px] font-bold px-3 py-1 rounded-full mb-3 ${
                    pkg.is_popular
                      ? "bg-[#FF4D8D] text-white"
                      : "bg-pink-50 text-[#FF4D8D]"
                  }`}
                >
                  {lang === "bn" ? pkg.badge_bn : pkg.badge_en}
                </span>

                <h2 className="text-lg font-extrabold">
                  {lang === "bn" ? pkg.name_bn : pkg.name_en}
                </h2>

                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold">৳{pkg.price_bdt}</span>
                  <span
                    className={`text-xs ${pkg.is_popular ? "text-pink-200" : "text-[#6B5B6E]"}`}
                  >
                    / {pkg.duration_days} {t.packagesSection.days}
                  </span>
                </div>

                <div
                  className={`mt-4 rounded-xl p-3 text-xs font-bold space-y-1 ${
                    pkg.is_popular ? "bg-white/10" : "bg-pink-50/70"
                  }`}
                >
                  <p>
                    • {pkg.interests_quota} {t.packagesSection.interests}
                  </p>
                  <p>
                    • {pkg.contacts_quota} {t.packagesSection.contacts}
                  </p>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs">
                  {features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#FF4D8D] shrink-0 mt-0.5" />
                      <span className={pkg.is_popular ? "text-pink-50/90" : "text-[#4A3B4D]"}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    router.push("/auth");
                    return;
                  }
                  setSelectedPkg(pkg);
                }}
                className={`mt-6 w-full py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  pkg.is_popular
                    ? "bg-[#FF4D8D] hover:bg-[#E63977] text-white shadow-lg shadow-pink-500/25"
                    : "bg-pink-50 hover:bg-[#FF4D8D] text-[#FF4D8D] hover:text-white"
                }`}
              >
                {t.packagesSection.choosePlan}
              </button>
            </div>
          );
        })}
      </div>

      {/* Checkout Modal */}
      {selectedPkg && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl border border-pink-100">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1F1622]">
                {lang === "bn" ? "প্যাকেজ পেমেন্ট সম্পন্ন করুন" : "Complete Package Checkout"}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="p-1.5 rounded-full hover:bg-pink-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-pink-50/70 border border-pink-100 p-4 flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-[#1F1622]">
                  {lang === "bn" ? selectedPkg.name_bn : selectedPkg.name_en}
                </p>
                <p className="text-xs text-[#6B5B6E]">
                  {selectedPkg.interests_quota} Interests · {selectedPkg.contacts_quota} Contacts (
                  {selectedPkg.duration_days} Days)
                </p>
              </div>
              <span className="text-xl font-extrabold text-[#FF4D8D]">
                ৳{selectedPkg.price_bdt}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#5C4B5E]">
                {lang === "bn" ? "পেমেন্ট মাধ্যম নির্বাচন করুন" : "Select Payment Method"}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(["bKash", "Nagad", "Card"] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-3 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 cursor-pointer ${
                      paymentMethod === method
                        ? "border-[#FF4D8D] bg-pink-50 text-[#FF4D8D]"
                        : "border-pink-200 text-[#4A3B4D]"
                    }`}
                  >
                    {method === "Card" ? (
                      <CreditCard className="w-4 h-4" />
                    ) : (
                      <Smartphone className="w-4 h-4" />
                    )}
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#6B5B6E] bg-emerald-50/70 border border-emerald-100 rounded-xl p-3">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {lang === "bn"
                  ? "ডেমো স্যান্ডবক্স পেমেন্ট: কনফার্ম করলেই সাথে সাথে ক্রেডিট যুক্ত হবে।"
                  : "Instant sandbox activation: credits are added immediately to your account."}
              </span>
            </div>

            <button
              type="button"
              disabled={paying}
              onClick={handleConfirmPurchase}
              className="w-full py-3.5 rounded-xl text-sm font-bold text-white brand-gradient brand-gradient-hover shadow-lg shadow-pink-500/20 cursor-pointer disabled:opacity-60"
            >
              {paying
                ? "Processing..."
                : lang === "bn"
                  ? `৳${selectedPkg.price_bdt} পেমেন্ট নিশ্চিত করুন (${paymentMethod})`
                  : `Pay ৳${selectedPkg.price_bdt} via ${paymentMethod}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PackagesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
          Loading packages...
        </div>
      }
    >
      <PackagesContent />
    </Suspense>
  );
}
