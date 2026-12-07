"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart, Lock, Mail, Sparkles, UserCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function AuthPage() {
  const { lang, refreshSession } = useApp();
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performLogin = async (idValue: string, passValue: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: idValue, password: passValue }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { role?: string };
      };
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      await refreshSession();
      router.push(
        data.user?.role === "admin"
          ? "/admin"
          : data.user?.role === "partner"
            ? "/partner"
            : "/dashboard"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin(identifier, password);
  };

  return (
    <div className="hero-gradient py-12 sm:py-16 px-4">
      <div className="max-w-md mx-auto card-elevated rounded-3xl p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl brand-gradient text-white flex items-center justify-center mx-auto shadow-md shadow-pink-500/20">
            <Heart className="w-6 h-6 fill-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#1F1622]">
            {lang === "bn" ? "অ্যাকাউন্টে সাইন ইন করুন" : "Welcome Back"}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5B6E]">
            {lang === "bn"
              ? "আপনার ইমেইল বা মোবাইল নম্বর দিয়ে লগইন করুন"
              : "Sign in with your email or Bangladesh mobile number"}
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {lang === "bn" ? "ইমেইল বা ফোন নম্বর" : "Email or Phone Number"}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#6B5B6E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="groom@demo.bd or +88017..."
                className="w-full rounded-xl border border-pink-200 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C4B5E] mb-1">
              {lang === "bn" ? "পাসওয়ার্ড" : "Password"}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6B5B6E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-pink-200 bg-white pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-sm font-bold text-white brand-gradient brand-gradient-hover shadow-md shadow-pink-500/20 cursor-pointer disabled:opacity-60"
          >
            {loading
              ? lang === "bn"
                ? "লগইন হচ্ছে..."
                : "Signing In..."
              : lang === "bn"
                ? "সাইন ইন করুন"
                : "Sign In"}
          </button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="pt-4 border-t border-pink-100 space-y-2.5">
          <p className="text-xs font-bold text-[#1F1622] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#FF4D8D]" />
            {lang === "bn" ? "১-ক্লিক ডেমো লগইন (টেস্ট করার জন্য)" : "1-Click Demo Accounts"}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void performLogin("groom@demo.bd", "demo1234")}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-xs font-semibold text-[#1F1622] cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#FF4D8D]" />
              {lang === "bn" ? "পাত্র ডেমো (Tanvir)" : "Demo Groom (Tanvir)"}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void performLogin("bride@demo.bd", "demo1234")}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-xs font-semibold text-[#1F1622] cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#FF4D8D]" />
              {lang === "bn" ? "পাত্রী ডেমো (Nusrat)" : "Demo Bride (Nusrat)"}
            </button>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void performLogin("admin@demo.bd", "admin1234")}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#1F1622] hover:bg-[#352639] text-xs font-semibold text-white cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#FF4D8D]" />
            {lang === "bn" ? "অ্যাডমিন প্যানেল ডেমো (Admin)" : "Demo Admin Panel (admin@demo.bd)"}
          </button>
          <Link
            href="/partner"
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-semibold text-indigo-900"
          >
            {lang === "bn" ? "পার্টনার প্যানেল লগইন (/partner)" : "Partner Panel Login (/partner)"}
          </Link>
        </div>

        <p className="text-center text-xs text-[#6B5B6E]">
          {lang === "bn" ? "নতুন ব্যবহারকারী?" : "New to Marital Bond?"}{" "}
          <Link href="/register" className="font-bold text-[#FF4D8D] hover:underline">
            {lang === "bn" ? "ফ্রি বায়োডাটা তৈরি করুন" : "Create Free Biodata"}
          </Link>
        </p>
      </div>
    </div>
  );
}
