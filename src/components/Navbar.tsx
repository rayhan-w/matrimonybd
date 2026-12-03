"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, ShieldCheck, Sparkles, User, X, LogOut, Coins } from "lucide-react";
import { useState } from "react";
import { useApp } from "./AppProvider";

export function Navbar() {
  const { lang, setLang, t, user, myProfile, logout } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/profiles", label: t.nav.browse },
    { href: "/packages", label: t.nav.packages },
    { href: "/safety", label: t.nav.safety },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-pink-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-xl brand-gradient flex items-center justify-center text-white shadow-md shadow-pink-500/20 group-hover:scale-105 transition-transform">
            <Heart className="w-5 h-5 fill-white" />
          </div>
          <div className="leading-tight">
            <span className="font-bold text-lg tracking-tight text-[#1F1622] block">
              {t.brandName}
            </span>
            <span className="text-[10px] font-medium text-[#FF4D8D] hidden sm:block">
              {lang === "bn" ? "ম্যাট্রিমনি.কম.বিডি অনুপ্রাণিত" : "Verified Matchmaking BD"}
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-pink-50 text-[#FF4D8D]"
                    : "text-[#4A3B4D] hover:text-[#FF4D8D] hover:bg-pink-50/50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {user && (
            <Link
              href={user.role === "admin" ? "/admin" : "/dashboard"}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                pathname.startsWith("/dashboard") || pathname.startsWith("/admin")
                  ? "bg-pink-50 text-[#FF4D8D]"
                  : "text-[#4A3B4D] hover:text-[#FF4D8D] hover:bg-pink-50/50"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {user.role === "admin"
                ? lang === "bn"
                  ? "অ্যাডমিন প্যানেল"
                  : "Admin Panel"
                : t.nav.dashboard}
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {/* Language Switcher */}
          <div
            className="inline-flex items-center rounded-full bg-pink-50/90 border border-pink-200 p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language toggle"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                lang === "en"
                  ? "bg-[#FF4D8D] text-white shadow-sm"
                  : "text-[#6B5B6E] hover:text-[#1F1622]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`px-2.5 py-1 rounded-full transition-all cursor-pointer ${
                lang === "bn"
                  ? "bg-[#FF4D8D] text-white shadow-sm"
                  : "text-[#6B5B6E] hover:text-[#1F1622]"
              }`}
            >
              বাংলা
            </button>
          </div>

          {user ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="/packages"
                title="Credits Remaining"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition-colors"
              >
                <Coins className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {user.interests_remaining}I · {user.contacts_remaining}C
                </span>
              </Link>
              <Link
                href={user.role === "admin" ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1F1622] text-white text-xs font-semibold hover:bg-[#352639] transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#FF4D8D]" />
                <span className="max-w-[120px] truncate">
                  {user.role === "admin"
                    ? "Admin"
                    : myProfile?.full_name.split(" ")[0] || t.nav.dashboard}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={t.nav.signOut}
                className="p-2 rounded-full text-[#6B5B6E] hover:text-[#FF4D8D] hover:bg-pink-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="/auth"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#1F1622] hover:bg-pink-50 transition-colors"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white brand-gradient brand-gradient-hover shadow-md shadow-pink-500/20 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                {t.nav.getStarted}
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#1F1622] hover:bg-pink-50"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-pink-100 bg-white px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                pathname === item.href
                  ? "bg-pink-50 text-[#FF4D8D]"
                  : "text-[#1F1622] hover:bg-pink-50/50"
              }`}
            >
              {item.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link
                href={user.role === "admin" ? "/admin" : "/dashboard"}
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-pink-50 text-[#FF4D8D]"
              >
                {user.role === "admin"
                  ? "Admin Panel"
                  : `${t.nav.dashboard} (${user.interests_remaining}I · ${user.contacts_remaining}C)`}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                {t.nav.signOut}
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                href="/auth"
                onClick={() => setMobileOpen(false)}
                className="text-center px-3.5 py-2.5 rounded-xl text-sm font-semibold border border-pink-200 text-[#1F1622]"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="text-center px-3.5 py-2.5 rounded-xl text-sm font-semibold text-white brand-gradient"
              >
                {t.nav.getStarted}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
