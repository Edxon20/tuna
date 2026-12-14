"use client";

import React from "react";
import { TunoAnimated } from "@/components/ui/tuno-animated";

export function TunoToast({
  visible,
  title,
  subtitle,
  pose = "celebrate",
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  pose?: "celebrate" | "wave" | "curious";
}) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-5 z-50 flex max-w-xs animate-in fade-in slide-in-from-bottom-4 items-center gap-3 rounded-2xl border border-teal-600/30 bg-white px-4 py-3 shadow-xl duration-200 dark:border-teal-500/40 dark:bg-slate-900"
    >
      <TunoAnimated mode={pose === "curious" ? "loading" : "celebrate"} size="md" />
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
        {subtitle && (
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
