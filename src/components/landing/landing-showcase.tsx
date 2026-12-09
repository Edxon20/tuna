"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Palette } from "lucide-react";
import { Proposal1Editorial } from "@/components/landing/proposals/Proposal1Editorial";
import { Proposal2AppleShopify } from "@/components/landing/proposals/Proposal2AppleShopify";
import { Proposal3HotmartCro } from "@/components/landing/proposals/Proposal3HotmartCro";
import { Proposal4DarkStudio } from "@/components/landing/proposals/Proposal4DarkStudio";
import { Proposal5TunaSignature } from "@/components/landing/proposals/Proposal5TunaSignature";
import { Proposal6PopGumroad } from "@/components/landing/proposals/Proposal6PopGumroad";

const PROPOSALS = [
  { id: 1, name: "Editorial Boutique", tag: "Gumroad + Apple", Component: Proposal1Editorial },
  { id: 2, name: "Apple + Shopify", tag: "Keynote Ultra-Clean", Component: Proposal2AppleShopify },
  { id: 3, name: "Hotmart CRO", tag: "Conversión Agresiva", Component: Proposal3HotmartCro },
  { id: 4, name: "Dark Studio Pro", tag: "Obsidian Premium", Component: Proposal4DarkStudio },
  { id: 5, name: "TUNA Signature", tag: "Fusión Dorada", Component: Proposal5TunaSignature },
  { id: 6, name: "Pop Gumroad", tag: "Neo-Editorial Audaz", Component: Proposal6PopGumroad },
] as const;

export function LandingShowcase() {
  const [activeId, setActiveId] = useState<number>(1);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = Number(window.localStorage.getItem("tuna_landing_proposal"));
        if (saved >= 1 && saved <= 6) setActiveId(saved);
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  function selectProposal(id: number) {
    setActiveId(id);
    try {
      window.localStorage.setItem("tuna_landing_proposal", String(id));
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const current = PROPOSALS.find((p) => p.id === activeId) ?? PROPOSALS[0];
  const ActiveComponent = current.Component;

  return (
    <div className="relative pb-16">
      <ActiveComponent />

      {/* Floating 6-Proposal Switcher Panel */}
      <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-neutral-950/90 px-4 py-2.5 text-xs font-bold text-white shadow-2xl backdrop-blur-xl transition hover:scale-105"
          >
            <Palette className="h-3.5 w-3.5 text-amber-400" />
            <span>
              Propuesta {current.id}/6: {current.name}
            </span>
            <Eye className="h-3.5 w-3.5 opacity-70" />
          </button>
        ) : (
          <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/15 bg-neutral-950/92 px-3 py-2.5 text-white shadow-2xl backdrop-blur-xl sm:flex-row sm:gap-3 sm:rounded-full sm:px-4">
            <div className="flex items-center gap-2 pr-1">
              <Palette className="h-4 w-4 text-amber-400" />
              <div className="text-left leading-tight">
                <div className="text-xs font-extrabold">{current.name}</div>
                <div className="text-[10px] text-neutral-400">{current.tag}</div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => selectProposal(activeId === 1 ? 6 : activeId - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Propuesta anterior"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              {PROPOSALS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProposal(p.id)}
                  title={`${p.id}. ${p.name} — ${p.tag}`}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold transition ${
                    p.id === activeId
                      ? "bg-amber-400 text-black shadow-sm"
                      : "bg-white/10 text-neutral-300 hover:bg-white/20 hover:text-white"
                  }`}
                >
                  {p.id}
                </button>
              ))}

              <button
                type="button"
                onClick={() => selectProposal(activeId === 6 ? 1 : activeId + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                aria-label="Propuesta siguiente"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Minimizar panel de propuestas"
              className="hidden h-7 w-7 items-center justify-center rounded-full bg-white/10 text-neutral-300 transition hover:bg-white/20 hover:text-white sm:flex"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
