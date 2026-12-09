"use client";

import React from "react";

export interface SocialBarProps {
  instagramHandle?: string | null;
  showInstagram?: boolean;
  tiktokHandle?: string | null;
  showTiktok?: boolean;
  whatsappContact?: string | null;
  showWhatsapp?: boolean;
  fallbackWhatsappPhone?: string | null;
  youtubeHandle?: string | null;
  showYoutube?: boolean;
  twitchHandle?: string | null;
  showTwitch?: boolean;
  variant?: "hero" | "footer";
}

function normalizeUrl(platform: "tiktok" | "instagram" | "whatsapp" | "youtube" | "twitch", raw: string) {
  const val = raw.trim();
  if (/^https?:\/\//i.test(val)) return val;
  const clean = val.replace(/^@/, "");
  switch (platform) {
    case "tiktok":
      return `https://www.tiktok.com/@${clean}`;
    case "instagram":
      return `https://www.instagram.com/${clean}`;
    case "whatsapp": {
      const digits = val.replace(/\D/g, "");
      return `https://wa.me/${digits}`;
    }
    case "youtube":
      return `https://www.youtube.com/@${clean}`;
    case "twitch":
      return `https://www.twitch.tv/${clean}`;
  }
}

function displayLabel(platform: string, raw: string) {
  const val = raw.trim();
  if (/^https?:\/\//i.test(val)) return platform;
  return val;
}

export function StorefrontSocialBar({
  instagramHandle,
  showInstagram,
  tiktokHandle,
  showTiktok,
  whatsappContact,
  showWhatsapp,
  fallbackWhatsappPhone,
  youtubeHandle,
  showYoutube,
  twitchHandle,
  showTwitch,
  variant = "footer",
}: SocialBarProps) {
  const whatsappVal = (whatsappContact || fallbackWhatsappPhone || "").trim();

  const items: Array<{
    key: "tiktok" | "instagram" | "whatsapp" | "youtube" | "twitch";
    name: string;
    href: string;
    label: string;
    icon: React.ReactNode;
  }> = [];

  if (showTiktok && tiktokHandle?.trim()) {
    items.push({
      key: "tiktok",
      name: "TikTok",
      href: normalizeUrl("tiktok", tiktokHandle),
      label: displayLabel("TikTok", tiktokHandle),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.16Z" />
        </svg>
      ),
    });
  }

  if (showInstagram && instagramHandle?.trim()) {
    items.push({
      key: "instagram",
      name: "Instagram",
      href: normalizeUrl("instagram", instagramHandle),
      label: displayLabel("Instagram", instagramHandle),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5Zm9.5 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
        </svg>
      ),
    });
  }

  if (showWhatsapp && whatsappVal) {
    items.push({
      key: "whatsapp",
      name: "WhatsApp",
      href: normalizeUrl("whatsapp", whatsappVal),
      label: "WhatsApp",
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M12.04 2a9.93 9.93 0 0 0-8.58 14.9L2 22l5.26-1.38A9.93 9.93 0 1 0 12.04 2Zm0 18.14a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.21 8.21 0 1 1 7 3.86Zm4.5-6.15c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.55.12-.17.25-.64.8-.78.97-.15.17-.29.19-.54.06-.25-.12-1.04-.38-1.99-1.22-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.55-1.34-.76-1.83-.2-.48-.4-.42-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.64 4.19 3.7.59.25 1.04.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.21-.58.21-1.07.15-1.17-.07-.1-.23-.16-.48-.29Z" />
        </svg>
      ),
    });
  }

  if (showYoutube && youtubeHandle?.trim()) {
    items.push({
      key: "youtube",
      name: "YouTube",
      href: normalizeUrl("youtube", youtubeHandle),
      label: displayLabel("YouTube", youtubeHandle),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.56 12 3.56 12 3.56s-7.5 0-9.38.51A3.01 3.01 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.01 3.01 0 0 0 2.12-2.13A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.24 3.6-6.24 3.6Z" />
        </svg>
      ),
    });
  }

  if (showTwitch && twitchHandle?.trim()) {
    items.push({
      key: "twitch",
      name: "Twitch",
      href: normalizeUrl("twitch", twitchHandle),
      label: displayLabel("Twitch", twitchHandle),
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M4.29 2 2 5.71V20h5.14v2.57h2.57L12.29 20h3.43L22 13.71V2H4.29Zm15.42 10.86-2.85 2.85h-4.29l-2.57 2.57v-2.57H5.43V4.29h14.28v8.57Zm-2.85-5.15h-2v4.86h2V7.71Zm-5.15 0h-2v4.86h2V7.71Z" />
        </svg>
      ),
    });
  }

  if (items.length === 0) return null;

  const pillClass =
    variant === "hero"
      ? "inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/25"
      : "inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700";

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className={pillClass}
        >
          {item.icon}
          <span>{item.label}</span>
        </a>
      ))}
    </div>
  );
}
