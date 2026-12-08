"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, MessageCircle, ShieldCheck, Sparkles, User, X, LogOut, Coins } from "lucide-react";
import { useState } from "react";
import { useApp } from "./AppProvider";

export function Navbar() {
  const {
    lang,
    setLang,
    t,
    user,
    myProfile,
    impersonatingAdmin,
    unreadMessages,
    exitImpersonation,
    settings,
    logout,
  } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleExitImpersonation = async () => {
    const dest = await exitImpersonation();
    if (dest) router.push(dest);
  };

  const brandName = lang === "bn" ? settings.brand_name_bn : settings.brand_name_en;
  const brandTagline = lang === "bn" ? settings.brand_tagline_bn : settings.brand_tagline_en;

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
      {impersonatingAdmin && (
        <div className="bg-amber-500 text-amber-950 px-3 sm:px-6 py-1.5 text-xs font-bold flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <span>
            {lang === "bn"
              ? `অ্যাডমিন মোড: ${user?.email} (${user?.role}) হিসেবে দেখছেন`
              : `Admin Mode: Viewing as ${user?.email} (${user?.role})`}
          </span>
          <button
            type="button"
            onClick={() => void handleExitImpersonation()}
            className="px-2.5 py-0.5 rounded-full bg-[#1F1622] text-white text-[11px] font-bold hover:opacity-90 cursor-pointer"
          >
            {lang === "bn" ? "অ্যাডমিন প্যানেলে ফিরুন" : "Return to Admin Panel"}
          </button>
        </div>
      )}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0 group">
          {settings.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={settings.logo_url}
              alt={brandName}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-contain bg-white border border-pink-100 p-0.5 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl brand-gradient flex items-center justify-center text-white shadow-md shadow-pink-500/20 group-hover:scale-105 transition-transform shrink-0">
              <Heart className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
            </div>
          )}
          <div className="leading-tight min-w-0">
            <span className="font-bold text-base sm:text-lg tracking-tight text-[#1F1622] block truncate">
              {brandName}
            </span>
            <span className="text-[10px] font-medium text-[#FF4D8D] hidden sm:block">
              {brandTagline}
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1">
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
          {user && user.role === "user" && (
            <>
              <Link
                href="/profile"
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  pathname.startsWith("/profile") && !pathname.startsWith("/profiles")
                    ? "bg-pink-50 text-[#FF4D8D]"
                    : "text-[#4A3B4D] hover:text-[#FF4D8D] hover:bg-pink-50/50"
                }`}
              >
                <User className="w-4 h-4" />
                {lang === "bn" ? "আমার প্রোফাইল" : "My Profile"}
              </Link>
              <Link
                href="/messages"
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 relative ${
                  pathname.startsWith("/messages")
                    ? "bg-pink-50 text-[#FF4D8D]"
                    : "text-[#4A3B4D] hover:text-[#FF4D8D] hover:bg-pink-50/50"
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>{lang === "bn" ? "মেসেজ" : "Messages"}</span>
                {unreadMessages > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FF4D8D] text-white text-[10px] font-bold leading-none">
                    {unreadMessages}
                  </span>
                )}
              </Link>
            </>
          )}
          {user && (
            <Link
              href={
                user.role === "admin"
                  ? "/admin"
                  : user.role === "partner"
                    ? "/partner"
                    : "/dashboard"
              }
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                pathname.startsWith("/dashboard") ||
                pathname.startsWith("/admin") ||
                pathname.startsWith("/partner")
                  ? "bg-pink-50 text-[#FF4D8D]"
                  : "text-[#4A3B4D] hover:text-[#FF4D8D] hover:bg-pink-50/50"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {user.role === "admin"
                ? lang === "bn"
                  ? "অ্যাডমিন প্যানেল"
                  : "Admin Panel"
                : user.role === "partner"
                  ? lang === "bn"
                    ? "পার্টনার প্যানেল"
                    : "Partner Panel"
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
            <div className="hidden lg:flex items-center gap-2">
              {user.role === "user" && (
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
              )}
              <Link
                href={
                  user.role === "admin"
                    ? "/admin"
                    : user.role === "partner"
                      ? "/partner"
                      : "/profile"
                }
                title={
                  user.role === "user"
                    ? lang === "bn"
                      ? "আমার প্রোফাইল"
                      : "My Profile"
                    : undefined
                }
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1F1622] text-white text-xs font-semibold hover:bg-[#352639] transition-colors"
              >
                <User className="w-3.5 h-3.5 text-[#FF4D8D]" />
                <span className="max-w-[120px] truncate">
                  {user.role === "admin"
                    ? "Admin"
                    : user.role === "partner"
                      ? "Partner"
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
            <div className="hidden lg:flex items-center gap-2">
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
            className="lg:hidden p-2 rounded-lg text-[#1F1622] hover:bg-pink-50 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-pink-100 bg-white px-4 py-4 space-y-2 max-h-[calc(100vh-4rem)] overflow-y-auto">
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
              {user.role === "user" && (
                <>
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                      pathname === "/profile"
                        ? "bg-pink-50 text-[#FF4D8D]"
                        : "text-[#1F1622] hover:bg-pink-50/50"
                    }`}
                  >
                    {lang === "bn" ? "আমার প্রোফাইল (দেখুন ও এডিট)" : "My Profile (View & Edit)"}
                  </Link>
                  <Link
                    href="/messages"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                      pathname === "/messages"
                        ? "bg-pink-50 text-[#FF4D8D]"
                        : "text-[#1F1622] hover:bg-pink-50/50"
                    }`}
                  >
                    <span>{lang === "bn" ? "মেসেজ" : "Messages"}</span>
                    {unreadMessages > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FF4D8D] text-white text-xs font-bold">
                        {unreadMessages}
                      </span>
                    )}
                  </Link>
                </>
              )}
              <Link
                href={
                  user.role === "admin"
                    ? "/admin"
                    : user.role === "partner"
                      ? "/partner"
                      : "/dashboard"
                }
                onClick={() => setMobileOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-pink-50 text-[#FF4D8D]"
              >
                {user.role === "admin"
                  ? "Admin Panel"
                  : user.role === "partner"
                    ? "Partner Panel"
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
