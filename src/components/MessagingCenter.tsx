"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCheck,
  ExternalLink,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import type { MessageItem, ProfileRecord } from "@/lib/types";

interface ConversationSummary {
  peerUserId: number;
  profile: ProfileRecord;
  lastMessage: string;
  lastSenderId: number;
  lastAt: string;
  unreadCount: number;
}

interface MessagingCenterProps {
  initialPeerUserId?: number;
}

function formatMsgTime(iso: string): string {
  if (!iso) return "";
  const normalized = iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatShortDate(iso: string): string {
  if (!iso) return "";
  const normalized = iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function MessagingCenter({ initialPeerUserId = 0 }: MessagingCenterProps) {
  const { lang, user, refreshSession } = useApp();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [suggestedPeers, setSuggestedPeers] = useState<ProfileRecord[]>([]);
  const [activePeerId, setActivePeerId] = useState<number>(initialPeerUserId);
  const [activePeerProfile, setActivePeerProfile] = useState<ProfileRecord | null>(null);
  const [thread, setThread] = useState<MessageItem[]>([]);
  const [search, setSearch] = useState("");
  const [msgInput, setMsgInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mobileShowThread, setMobileShowThread] = useState(initialPeerUserId > 0);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const prevThreadLenRef = useRef(0);

  const loadMessages = useCallback(
    async (peerId: number, syncNavbar = false) => {
      if (!user) return;
      try {
        const qs = peerId > 0 ? `?peerUserId=${peerId}` : "";
        const res = await fetch(`/api/messages${qs}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          conversations: ConversationSummary[];
          suggestedPeers: ProfileRecord[];
          activePeerProfile: ProfileRecord | null;
          thread: MessageItem[];
        };
        setConversations(data.conversations || []);
        setSuggestedPeers(data.suggestedPeers || []);
        setActivePeerProfile(data.activePeerProfile || null);
        setThread(data.thread || []);
        if (peerId === 0 && data.conversations?.length > 0) {
          setActivePeerId(data.conversations[0].peerUserId);
        }
        if (syncNavbar) {
          await refreshSession();
        }
      } finally {
        setLoading(false);
      }
    },
    [user, refreshSession]
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    const qs = activePeerId > 0 ? `?peerUserId=${activePeerId}` : "";
    fetch(`/api/messages${qs}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            conversations: ConversationSummary[];
            suggestedPeers: ProfileRecord[];
            activePeerProfile: ProfileRecord | null;
            thread: MessageItem[];
          } | null
        ) => {
          if (!active || !data) return;
          setConversations(data.conversations || []);
          setSuggestedPeers(data.suggestedPeers || []);
          setActivePeerProfile(data.activePeerProfile || null);
          setThread(data.thread || []);
          if (activePeerId === 0 && data.conversations?.length > 0) {
            setActivePeerId(data.conversations[0].peerUserId);
          }
          if (activePeerId > 0) {
            void refreshSession();
          }
        }
      )
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, activePeerId, refreshSession]);

  // Auto-poll every 4 seconds for real-time incoming messages & read receipts
  useEffect(() => {
    if (!user) return;
    const timer = window.setInterval(() => {
      void loadMessages(activePeerId, false);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [user, activePeerId, loadMessages]);

  useEffect(() => {
    if (thread.length > prevThreadLenRef.current) {
      threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevThreadLenRef.current = thread.length;
  }, [thread.length]);

  const handleSelectPeer = (peerId: number) => {
    prevThreadLenRef.current = 0;
    setActivePeerId(peerId);
    setMobileShowThread(true);
  };

  const sendText = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!activePeerId || !clean || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverUserId: activePeerId, body: clean }),
      });
      if (res.ok) {
        setMsgInput("");
        await loadMessages(activePeerId, true);
        threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendText(msgInput);
  };

  const handleDeleteMessage = async (msgId: number) => {
    const res = await fetch(`/api/messages?id=${msgId}`, { method: "DELETE" });
    if (res.ok) {
      await loadMessages(activePeerId, false);
    }
  };

  if (!user) return null;

  const q = search.trim().toLowerCase();
  const filteredConvs = conversations.filter(
    (c) =>
      !q ||
      c.profile.full_name.toLowerCase().includes(q) ||
      c.profile.biodata_code.toLowerCase().includes(q) ||
      c.profile.district.toLowerCase().includes(q)
  );
  const filteredSuggested = suggestedPeers.filter(
    (p) =>
      !q ||
      p.full_name.toLowerCase().includes(q) ||
      p.biodata_code.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q)
  );

  const activePeer =
    activePeerProfile ||
    conversations.find((c) => c.peerUserId === activePeerId)?.profile ||
    suggestedPeers.find((p) => p.user_id === activePeerId) ||
    null;

  const icebreakers =
    lang === "bn"
      ? [
          "আসসালামু আলাইকুম, আপনার বায়োডাটা ভালো লেগেছে।",
          "আমাদের পরিবার কথা বলতে আগ্রহী—কখন সুবিধা হবে?",
          "হ্যালো! আপনার সম্পর্কে আরও একটু জানতে চাই।",
        ]
      : [
          "Assalamu Alaikum! I really liked your biodata.",
          "Our family would love to connect this weekend.",
          "Hello! Would you like to share a good time to talk?",
        ];

  return (
    <div className="card-elevated rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[600px] sm:h-[640px] border border-pink-100 bg-white">
      {/* Left Sidebar: Conversations + Contacts */}
      <div
        className={`md:col-span-4 min-w-0 border-b md:border-b-0 md:border-r border-pink-100 bg-pink-50/25 flex flex-col h-full overflow-hidden ${
          mobileShowThread ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="p-3.5 border-b border-pink-100 bg-white/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#1F1622] flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-[#FF4D8D]" />
              {lang === "bn" ? "মেসেজ ইনবক্স" : "Conversations"}
            </h3>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-pink-50 text-[#FF4D8D]">
              {conversations.length}
            </span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6B5B6E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === "bn" ? "নাম বা কোড খুঁজুন..." : "Search name or code..."}
              className="w-full rounded-xl border border-pink-200 bg-white pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/30"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {loading ? (
            <p className="text-xs text-[#6B5B6E] p-3 text-center">
              {lang === "bn" ? "লোড হচ্ছে..." : "Loading chats..."}
            </p>
          ) : filteredConvs.length === 0 && filteredSuggested.length === 0 ? (
            <div className="text-center p-6 space-y-3">
              <p className="text-xs text-[#6B5B6E]">
                {lang === "bn"
                  ? "এখনো কোনো কথোপকথন নেই। প্রোফাইল ব্রাউজ করে ইন্টারেস্ট পাঠান বা কন্টাক্ট আনলক করুন।"
                  : "No conversations yet. Send an interest or unlock a contact to start chatting."}
              </p>
              <Link
                href="/profiles"
                className="inline-block px-4 py-2 rounded-xl text-xs font-bold text-white brand-gradient"
              >
                {lang === "bn" ? "প্রোফাইল দেখুন" : "Browse Profiles"}
              </Link>
            </div>
          ) : (
            <>
              {filteredConvs.map((c) => {
                const isActive = activePeerId === c.peerUserId;
                return (
                  <button
                    key={c.peerUserId}
                    type="button"
                    onClick={() => handleSelectPeer(c.peerUserId)}
                    className={`w-full text-left p-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-3 ${
                      isActive
                        ? "bg-[#FF4D8D] text-white shadow-sm"
                        : "bg-white hover:bg-pink-50 text-[#1F1622] border border-pink-100/70"
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-pink-100 bg-pink-50">
                      <ProfileAvatar
                        gender={c.profile.gender}
                        variant={c.profile.avatar_variant}
                        photoUrl={c.profile.photo_url}
                        fullName={c.profile.full_name}
                        isProtected={c.profile.photo_privacy === "protected"}
                        canReveal={
                          Boolean(c.profile.contact_unlocked) ||
                          c.profile.interest_status === "accepted"
                        }
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="font-bold text-xs sm:text-sm truncate">
                          {c.profile.full_name}
                        </p>
                        <span
                          className={`text-[10px] shrink-0 ${
                            isActive ? "text-pink-100" : "text-[#6B5B6E]"
                          }`}
                        >
                          {formatShortDate(c.lastAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p
                          className={`text-xs truncate ${
                            isActive ? "text-pink-100" : "text-[#6B5B6E]"
                          }`}
                        >
                          {c.lastSenderId === user.id
                            ? `${lang === "bn" ? "আপনি: " : "You: "}${c.lastMessage}`
                            : c.lastMessage}
                        </p>
                        {c.unreadCount > 0 && !isActive && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#FF4D8D] text-white text-[10px] font-bold shrink-0">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

              {filteredSuggested.length > 0 && (
                <div className="pt-3 space-y-1.5">
                  <p className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#6B5B6E]">
                    {lang === "bn" ? "নতুন চ্যাট শুরু করুন" : "Start New Chat"}
                  </p>
                  {filteredSuggested.map((p) => (
                    <button
                      key={p.user_id}
                      type="button"
                      onClick={() => handleSelectPeer(p.user_id)}
                      className={`w-full text-left p-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-2.5 ${
                        activePeerId === p.user_id
                          ? "bg-[#FF4D8D] text-white"
                          : "bg-white/90 hover:bg-pink-50 text-[#1F1622] border border-dashed border-pink-200"
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 bg-pink-50">
                        <ProfileAvatar
                          gender={p.gender}
                          variant={p.avatar_variant}
                          photoUrl={p.photo_url}
                          fullName={p.full_name}
                          isProtected={false}
                          canReveal
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-xs truncate">{p.full_name}</p>
                        <p
                          className={`text-[10px] truncate ${
                            activePeerId === p.user_id ? "text-pink-100" : "text-[#6B5B6E]"
                          }`}
                        >
                          {p.biodata_code} · {p.district}
                        </p>
                      </div>
                      <Sparkles
                        className={`w-3.5 h-3.5 shrink-0 ${
                          activePeerId === p.user_id ? "text-white" : "text-[#FF4D8D]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Right Panel: Active Chat Thread */}
      <div
        className={`md:col-span-8 min-w-0 flex flex-col h-full overflow-hidden bg-gradient-to-b from-white to-pink-50/20 ${
          mobileShowThread ? "flex" : "hidden md:flex"
        }`}
      >
        {activePeer ? (
          <>
            {/* Chat Header */}
            <div className="px-4 py-3 border-b border-pink-100 bg-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="md:hidden p-1.5 rounded-lg hover:bg-pink-50 text-[#1F1622] cursor-pointer"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-pink-100 bg-pink-50 shrink-0">
                  <ProfileAvatar
                    gender={activePeer.gender}
                    variant={activePeer.avatar_variant}
                    photoUrl={activePeer.photo_url}
                    fullName={activePeer.full_name}
                    isProtected={activePeer.photo_privacy === "protected"}
                    canReveal={
                      Boolean(activePeer.contact_unlocked) ||
                      activePeer.interest_status === "accepted"
                    }
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-extrabold text-sm text-[#1F1622] truncate">
                      {activePeer.full_name}
                    </h4>
                    {(activePeer.nid_verified || activePeer.phone_verified) && (
                      <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B5B6E] truncate">
                    {activePeer.biodata_code} · {activePeer.age}y · {activePeer.profession} ·{" "}
                    {activePeer.district}
                  </p>
                </div>
              </div>
              <Link
                href={`/profiles/${activePeer.id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pink-50 text-[#FF4D8D] text-xs font-bold hover:bg-pink-100 shrink-0"
              >
                <span className="hidden sm:inline">
                  {lang === "bn" ? "বায়োডাটা" : "Biodata"}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Thread Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {thread.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-pink-50 text-[#FF4D8D] flex items-center justify-center">
                    <MessageCircle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <p className="font-bold text-sm text-[#1F1622]">
                      {lang === "bn"
                        ? `${activePeer.full_name}-এর সাথে কথোপকথন শুরু করুন`
                        : `Start chatting with ${activePeer.full_name}`}
                    </p>
                    <p className="text-xs text-[#6B5B6E]">
                      {lang === "bn"
                        ? "নিচের যেকোনো একটি দ্রুত বার্তা সিলেক্ট করুন বা নিজে লিখুন:"
                        : "Pick a respectful icebreaker below or write your own message:"}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 max-w-md">
                    {icebreakers.map((tip) => (
                      <button
                        key={tip}
                        type="button"
                        onClick={() => void sendText(tip)}
                        className="px-3 py-1.5 rounded-full bg-white border border-pink-200 text-xs font-medium text-[#4A3B4D] hover:border-[#FF4D8D] hover:text-[#FF4D8D] cursor-pointer"
                      >
                        {tip}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                thread.map((m) => {
                  const mine = m.sender_user_id === user.id;
                  return (
                    <div
                      key={m.id}
                      className={`group flex items-end gap-1.5 ${
                        mine ? "justify-end" : "justify-start"
                      }`}
                    >
                      {mine && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteMessage(m.id)}
                          title={lang === "bn" ? "মুছে ফেলুন" : "Delete message"}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <div
                        className={`max-w-[82%] sm:max-w-[75%] break-words rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                          mine
                            ? "bg-[#FF4D8D] text-white rounded-br-sm"
                            : "bg-white text-[#1F1622] border border-pink-100 rounded-bl-sm"
                        }`}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                        <div
                          className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                            mine ? "text-pink-100" : "text-[#6B5B6E]"
                          }`}
                        >
                          <span>{formatMsgTime(m.created_at)}</span>
                          {mine &&
                            (m.is_read ? (
                              <CheckCheck className="w-3.5 h-3.5 text-white" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-pink-100" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={threadEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendMessage}
              className="p-3 sm:p-4 border-t border-pink-100 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={msgInput}
                onChange={(e) => setMsgInput(e.target.value)}
                placeholder={
                  lang === "bn"
                    ? "আপনার বার্তা লিখুন..."
                    : `Write a respectful message to ${activePeer.full_name.split(" ")[0]}...`
                }
                className="flex-1 rounded-xl border border-pink-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
              />
              <button
                type="submit"
                disabled={sending || !msgInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl text-sm font-bold text-white brand-gradient cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {sending
                    ? lang === "bn"
                      ? "পাঠানো হচ্ছে..."
                      : "Sending..."
                    : lang === "bn"
                      ? "পাঠান"
                      : "Send"}
                </span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-2">
            <MessageCircle className="w-10 h-10 text-pink-300" />
            <p className="text-sm font-bold text-[#1F1622]">
              {lang === "bn" ? "একটি কথোপকথন নির্বাচন করুন" : "Select a conversation"}
            </p>
            <p className="text-xs text-[#6B5B6E] max-w-xs">
              {lang === "bn"
                ? "বাম পাশ থেকে যেকোনো প্রোফাইল বেছে নিয়ে সরাসরি কথা বলা শুরু করুন।"
                : "Choose a member on the left to view messages or start a new chat."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
