"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getDict } from "@/lib/i18n";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/site-settings";
import type { Language, ProfileRecord, UserPublic } from "@/lib/types";

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: ReturnType<typeof getDict>;
  user: UserPublic | null;
  myProfile: ProfileRecord | null;
  impersonatingAdmin: { id: number; email: string } | null;
  unreadMessages: number;
  authLoading: boolean;
  settings: SiteSettings;
  refreshSession: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  exitImpersonation: () => Promise<string | null>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");
  const [user, setUser] = useState<UserPublic | null>(null);
  const [myProfile, setMyProfile] = useState<ProfileRecord | null>(null);
  const [impersonatingAdmin, setImpersonatingAdmin] = useState<{ id: number; email: string } | null>(
    null
  );
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [authLoading, setAuthLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let active = true;
    const saved = window.localStorage.getItem("matrimony_lang");
    if (saved === "bn" || saved === "en") {
      queueMicrotask(() => {
        if (active) setLangState(saved);
      });
    }
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            user: UserPublic | null;
            profile: ProfileRecord | null;
            unreadMessages?: number;
            impersonatingAdmin?: { id: number; email: string } | null;
          } | null
        ) => {
          if (!active) return;
          if (data) {
            setUser(data.user);
            setMyProfile(data.profile);
            setUnreadMessages(Number(data.unreadMessages ?? 0));
            setImpersonatingAdmin(data.impersonatingAdmin || null);
          }
        }
      )
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { settings?: SiteSettings } | null) => {
        if (active && data?.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.primary_color) {
      root.style.setProperty("--brand-primary", settings.primary_color);
    }
    if (settings.primary_dark_color) {
      root.style.setProperty("--brand-primary-dark", settings.primary_dark_color);
    }
    const brand = lang === "bn" ? settings.brand_name_bn : settings.brand_name_en;
    const tagline = lang === "bn" ? settings.brand_tagline_bn : settings.brand_tagline_en;
    if (settings.seo_title) {
      document.title = settings.seo_title;
    } else if (brand) {
      document.title = tagline ? `${brand} — ${tagline}` : brand;
    }

    const syncMeta = (name: string, content: string) => {
      if (!content) return;
      let el = document.querySelector(`meta[name="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute("name", name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };
    syncMeta("description", settings.seo_description);
    syncMeta("keywords", settings.seo_keywords);
  }, [settings, lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    window.localStorage.setItem("matrimony_lang", next);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: UserPublic | null;
          profile: ProfileRecord | null;
          unreadMessages?: number;
          impersonatingAdmin?: { id: number; email: string } | null;
        };
        setUser(data.user);
        setMyProfile(data.profile);
        setUnreadMessages(Number(data.unreadMessages ?? 0));
        setImpersonatingAdmin(data.impersonatingAdmin || null);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { settings?: SiteSettings };
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  const exitImpersonation = useCallback(async () => {
    const res = await fetch("/api/admin/impersonate", { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as { redirectTo?: string };
      await refreshSession();
      return data.redirectTo || "/admin";
    }
    return null;
  }, [refreshSession]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMyProfile(null);
    setUnreadMessages(0);
    setImpersonatingAdmin(null);
  }, []);

  const t = getDict(lang);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t,
        user,
        myProfile,
        impersonatingAdmin,
        unreadMessages,
        authLoading,
        settings,
        refreshSession,
        refreshSettings,
        exitImpersonation,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
