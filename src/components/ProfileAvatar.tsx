"use client";

import { Lock } from "lucide-react";

interface ProfileAvatarProps {
  gender: "Groom" | "Bride";
  variant: string;
  photoUrl?: string | null;
  fullName: string;
  isProtected?: boolean;
  canReveal?: boolean;
  className?: string;
}

const PALETTES: Record<
  string,
  { bg1: string; bg2: string; outfit: string; accent: string; skin: string; hair: string }
> = {
  "groom-1": {
    bg1: "#FCE7F3",
    bg2: "#FDE68A",
    outfit: "#1E293B",
    accent: "#FF4D8D",
    skin: "#E2A985",
    hair: "#1E1B18",
  },
  "groom-2": {
    bg1: "#E0F2FE",
    bg2: "#FCE7F3",
    outfit: "#312E81",
    accent: "#F59E0B",
    skin: "#D99B72",
    hair: "#171717",
  },
  "groom-3": {
    bg1: "#ECFDF5",
    bg2: "#FEF3C7",
    outfit: "#0F172A",
    accent: "#10B981",
    skin: "#E5B293",
    hair: "#27272A",
  },
  "groom-4": {
    bg1: "#FFF1F2",
    bg2: "#E0E7FF",
    outfit: "#4C1D95",
    accent: "#F43F5E",
    skin: "#D5956B",
    hair: "#18181B",
  },
  "bride-1": {
    bg1: "#FFE4E6",
    bg2: "#FEF3C7",
    outfit: "#BE185D",
    accent: "#F59E0B",
    skin: "#EAB696",
    hair: "#1C1917",
  },
  "bride-2": {
    bg1: "#FCE7F3",
    bg2: "#E0E7FF",
    outfit: "#9D174D",
    accent: "#FBBF24",
    skin: "#E2A684",
    hair: "#18181B",
  },
  "bride-3": {
    bg1: "#FEF2F2",
    bg2: "#FCE7F3",
    outfit: "#B91C1C",
    accent: "#F59E0B",
    skin: "#EDC0A5",
    hair: "#262626",
  },
  "bride-4": {
    bg1: "#F3E8FF",
    bg2: "#FFE4E6",
    outfit: "#047857",
    accent: "#FBBF24",
    skin: "#E5AD8B",
    hair: "#1C1917",
  },
};

export function ProfileAvatar({
  gender,
  variant,
  photoUrl,
  fullName,
  isProtected = false,
  canReveal = true,
  className = "w-full h-full",
}: ProfileAvatarProps) {
  const blurred = isProtected && !canReveal;
  const pal =
    PALETTES[variant] || (gender === "Bride" ? PALETTES["bride-1"] : PALETTES["groom-1"]);

  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl}
          alt={fullName}
          className={`w-full h-full object-cover transition-all duration-300 ${
            blurred ? "blur-lg scale-110 brightness-90" : ""
          }`}
        />
      ) : (
        <svg
          viewBox="0 0 240 240"
          className={`w-full h-full transition-all duration-300 ${
            blurred ? "blur-md scale-110 brightness-90" : ""
          }`}
          aria-label={fullName}
        >
          <defs>
            <linearGradient id={`grad-${variant}-${gender}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={pal.bg1} />
              <stop offset="100%" stopColor={pal.bg2} />
            </linearGradient>
          </defs>
          <rect width="240" height="240" fill={`url(#grad-${variant}-${gender})`} />
          <circle cx="195" cy="45" r="34" fill="#FFFFFF" fillOpacity="0.35" />
          <circle cx="42" cy="190" r="24" fill="#FF4D8D" fillOpacity="0.1" />

          {gender === "Bride" ? (
            <g>
              {/* Hair / Dupatta silhouette */}
              <path
                d="M72 110 C72 60, 168 60, 168 110 L176 200 L64 200 Z"
                fill={pal.hair}
              />
              {/* Neck */}
              <rect x="108" y="132" width="24" height="26" rx="10" fill={pal.skin} />
              {/* Saree / Salwar */}
              <path
                d="M52 240 C56 176, 86 156, 120 156 C154 156, 184 176, 188 240 Z"
                fill={pal.outfit}
              />
              {/* Saree drape / gold border */}
              <path
                d="M72 240 L146 164 L162 172 L98 240 Z"
                fill={pal.accent}
                fillOpacity="0.88"
              />
              {/* Face */}
              <ellipse cx="120" cy="100" rx="34" ry="40" fill={pal.skin} />
              {/* Hair parting */}
              <path
                d="M84 96 C86 60, 154 60, 156 96 C144 74, 96 74, 84 96 Z"
                fill={pal.hair}
              />
              {/* Bindi / Tikli accent */}
              <circle cx="120" cy="79" r="3" fill={pal.accent} />
              {/* Eyes & Gentle Smile */}
              <circle cx="107" cy="98" r="2.6" fill="#1F1622" />
              <circle cx="133" cy="98" r="2.6" fill="#1F1622" />
              <path
                d="M111 116 Q120 123 129 116"
                fill="none"
                stroke="#9D174D"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Earrings */}
              <circle cx="85" cy="108" r="3.5" fill={pal.accent} />
              <circle cx="155" cy="108" r="3.5" fill={pal.accent} />
            </g>
          ) : (
            <g>
              {/* Neck */}
              <rect x="107" y="130" width="26" height="28" rx="10" fill={pal.skin} />
              {/* Panjabi / Suit */}
              <path
                d="M48 240 C52 174, 84 156, 120 156 C156 156, 188 174, 192 240 Z"
                fill={pal.outfit}
              />
              {/* Collar & Placket */}
              <path d="M104 156 L120 182 L136 156 Z" fill="#FFFFFF" fillOpacity="0.92" />
              <line
                x1="120"
                y1="178"
                x2="120"
                y2="240"
                stroke={pal.accent}
                strokeWidth="3"
                strokeOpacity="0.85"
              />
              {/* Face */}
              <ellipse cx="120" cy="98" rx="34" ry="41" fill={pal.skin} />
              {/* Hair */}
              <path
                d="M84 94 C84 54, 156 54, 156 94 C150 75, 134 70, 118 72 C102 74, 90 80, 84 94 Z"
                fill={pal.hair}
              />
              {/* Eyes & Smile */}
              <circle cx="107" cy="97" r="2.7" fill="#1F1622" />
              <circle cx="133" cy="97" r="2.7" fill="#1F1622" />
              <path
                d="M111 116 Q120 122 129 116"
                fill="none"
                stroke="#7C2D12"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          )}
        </svg>
      )}

      {blurred && (
        <div className="absolute inset-0 bg-black/25 backdrop-blur-[2px] flex flex-col items-center justify-center text-white px-3 text-center">
          <div className="w-10 h-10 rounded-full bg-white/20 border border-white/40 flex items-center justify-center mb-1.5">
            <Lock className="w-4 h-4" />
          </div>
          <span className="text-[11px] font-medium tracking-wide drop-shadow">
            Protected Photo
          </span>
        </div>
      )}
    </div>
  );
}
