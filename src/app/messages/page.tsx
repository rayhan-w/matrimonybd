"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { MessageCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MessagingCenter } from "@/components/MessagingCenter";

function MessagesPageInner() {
  const { lang, user, authLoading } = useApp();
  const searchParams = useSearchParams();
  const peerParam = Number(searchParams.get("peer") || "0");

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
        {lang === "bn" ? "মেসেজ লোড হচ্ছে..." : "Loading messages..."}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-pink-50 text-[#FF4D8D] flex items-center justify-center mx-auto">
          <MessageCircle className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#1F1622]">
          {lang === "bn" ? "মেসেজ দেখতে সাইন ইন করুন" : "Sign In to Access Messages"}
        </h1>
        <p className="text-sm text-[#6B5B6E]">
          {lang === "bn"
            ? "আপনার ম্যাচ ও পরিবারগুলোর সাথে নিরাপদভাবে কথা বলতে লগইন করুন।"
            : "Sign in to chat securely with your accepted matches and unlocked contacts."}
        </p>
        <Link
          href="/auth"
          className="inline-block px-6 py-3 rounded-xl text-sm font-bold text-white brand-gradient"
        >
          {lang === "bn" ? "সাইন ইন" : "Sign In"}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1F1622]">
            {lang === "bn" ? "মেসেজ ও চ্যাট" : "Messages & Chat"}
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5B6E]">
            {lang === "bn"
              ? "রিয়েল-টাইম আপডেট, সিন স্ট্যাটাস এবং নিরাপদ কথোপকথন"
              : "Live updates, read receipts, and respectful family conversations"}
          </p>
        </div>
        <Link
          href="/profiles"
          className="px-4 py-2 rounded-xl bg-pink-50 border border-pink-200 text-xs font-bold text-[#FF4D8D] hover:bg-pink-100"
        >
          {lang === "bn" ? "নতুন ম্যাচ খুঁজুন" : "Browse Matches"}
        </Link>
      </div>

      <MessagingCenter key={peerParam} initialPeerUserId={peerParam} />
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-sm text-[#6B5B6E]">
          Loading messages...
        </div>
      }
    >
      <MessagesPageInner />
    </Suspense>
  );
}
