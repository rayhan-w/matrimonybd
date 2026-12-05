"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck,
  Briefcase,
  GraduationCap,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ProfileRecord } from "@/lib/types";
import { useApp } from "./AppProvider";
import { ProfileAvatar } from "./ProfileAvatar";

interface ProfileCardProps {
  profile: ProfileRecord;
  onShortlistChange?: (profileId: number, shortlisted: boolean) => void;
}

export function ProfileCard({ profile, onShortlistChange }: ProfileCardProps) {
  const { t, user, lang } = useApp();
  const router = useRouter();
  const [shortlisted, setShortlisted] = useState(Boolean(profile.is_shortlisted));
  const [saving, setSaving] = useState(false);

  const canRevealPhoto =
    Boolean(profile.contact_unlocked) ||
    profile.interest_status === "accepted" ||
    user?.id === profile.user_id;

  const toggleShortlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      router.push("/auth");
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: profile.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { shortlisted: boolean };
        setShortlisted(data.shortlisted);
        onShortlistChange?.(profile.id, data.shortlisted);
      }
    } finally {
      setSaving(false);
    }
  };

  const isFullyVerified = profile.nid_verified && profile.phone_verified;

  return (
    <div className="card-elevated rounded-2xl overflow-hidden flex flex-col group hover:-translate-y-0.5 transition-all duration-200">
      {/* Top Portrait */}
      <div className="relative h-56 w-full bg-pink-50">
        <ProfileAvatar
          gender={profile.gender}
          variant={profile.avatar_variant}
          photoUrl={profile.photo_url}
          fullName={profile.full_name}
          isProtected={profile.photo_privacy === "protected"}
          canReveal={canRevealPhoto}
          className="w-full h-full"
        />

        {/* Top Left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/95 text-[#1F1622] shadow-sm">
            {profile.biodata_code}
          </span>
          {(profile.nid_verified || profile.phone_verified) && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500 text-white shadow-sm">
              <BadgeCheck className="w-3.5 h-3.5" />
              {isFullyVerified
                ? lang === "bn"
                  ? "NID ও ফোন ভেরিফায়েড"
                  : "NID & Phone Verified"
                : t.featured.verified}
            </span>
          )}
        </div>

        {/* Shortlist Heart */}
        <button
          type="button"
          onClick={toggleShortlist}
          disabled={saving}
          title={shortlisted ? t.profileDetail.shortlisted : t.profileDetail.shortlist}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-md transition-all cursor-pointer ${
            shortlisted
              ? "bg-[#FF4D8D] text-white"
              : "bg-white/95 text-[#6B5B6E] hover:text-[#FF4D8D]"
          }`}
        >
          <Heart className={`w-4 h-4 ${shortlisted ? "fill-white" : ""}`} />
        </button>

        {/* Bottom Overlay Tag */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-[#1F1622]/75 backdrop-blur-sm text-white text-[11px] font-medium">
            {profile.gender === "Bride"
              ? lang === "bn"
                ? "পাত্রী"
                : "Bride"
              : lang === "bn"
                ? "পাত্র"
                : "Groom"}{" "}
            · {profile.religion}
          </span>
          {profile.is_featured && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-400/95 text-amber-950 text-[10px] font-bold">
              <Sparkles className="w-3 h-3" />
              {lang === "bn" ? "ফিচার্ড" : "Featured"}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h3 className="font-bold text-base text-[#1F1622] truncate">
              {profile.full_name}
            </h3>
            <p className="text-xs text-[#6B5B6E] mt-0.5 truncate">
              {profile.age} {t.featured.years} · {profile.height} · {profile.marital_status}
            </p>
          </div>
          {(profile.phone_verified && profile.nid_verified) && (
            <ShieldCheck
              className="w-4 h-4 text-emerald-600 shrink-0 mt-1"
              aria-label="Verified member"
            />
          )}
        </div>

        <div className="mt-3 space-y-1.5 text-xs text-[#4A3B4D] min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Briefcase className="w-3.5 h-3.5 text-[#FF4D8D] shrink-0" />
            <span className="truncate">{profile.profession}</span>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <GraduationCap className="w-3.5 h-3.5 text-[#FF4D8D] shrink-0" />
            <span className="truncate">{profile.education_detail}</span>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#FF4D8D] shrink-0" />
            <span className="truncate">
              {profile.current_city} ({lang === "bn" ? "বাড়ি:" : "Home:"} {profile.hometown})
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-pink-100 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#6B5B6E]">
            {lang === "bn" ? "পরিচালনায়:" : "By:"} {profile.managed_by}
          </span>
          <Link
            href={`/profiles/${profile.id}`}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white brand-gradient brand-gradient-hover shadow-sm transition-all"
          >
            {t.featured.viewBiodata}
          </Link>
        </div>
      </div>
    </div>
  );
}
