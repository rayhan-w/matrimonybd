"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getDict } from "@/lib/i18n";
import type { Language, ProfileRecord, UserPublic } from "@/lib/types";

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: ReturnType<typeof getDict>;
  user: UserPublic | null;
  myProfile: ProfileRecord | null;
  authLoading: boolean;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");
  const [user, setUser] = useState<UserPublic | null>(null);
  const [myProfile, setMyProfile] = useState<ProfileRecord | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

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
      .then((data: { user: UserPublic | null; profile: ProfileRecord | null } | null) => {
        if (!active) return;
        if (data) {
          setUser(data.user);
          setMyProfile(data.profile);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
        };
        setUser(data.user);
        setMyProfile(data.profile);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMyProfile(null);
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
        authLoading,
        refreshSession,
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
