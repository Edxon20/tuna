"use client";

import React, { useEffect, useState } from "react";

const CELEBRATE_FRAMES = [
  "/brand/tuno-wave.jpg",
  "/brand/tuno-celebrate.jpg",
  "/brand/tuno-celebrate.jpg",
  "/brand/tuno-wave.jpg",
  "/brand/tuno-celebrate.jpg",
];

const LOADING_FRAMES = [
  "/brand/tuno-curious.jpg",
  "/brand/tuno-wave.jpg",
  "/brand/tuno-curious.jpg",
  "/brand/tuno-celebrate.jpg",
];

export function TunoAnimated({
  mode = "celebrate",
  size = "md",
}: {
  mode?: "celebrate" | "loading";
  size?: "sm" | "md" | "lg";
}) {
  const frames = mode === "loading" ? LOADING_FRAMES : CELEBRATE_FRAMES;
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    const intervalMs = mode === "loading" ? 420 : 260;
    const id = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [frames.length, mode]);

  const sizeClass =
    size === "sm"
      ? "h-10 w-10"
      : size === "lg"
        ? "h-16 w-16"
        : "h-12 w-12";

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      {mode === "loading" && (
        <span
          aria-hidden="true"
          className="absolute -inset-1 rounded-full border-2 border-teal-600/20 border-t-teal-600 animate-spin"
        />
      )}
      {mode === "celebrate" && (
        <>
          <span
            aria-hidden="true"
            className="animate-tuno-sparkle absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400"
          />
          <span
            aria-hidden="true"
            className="animate-tuno-sparkle absolute -left-1 bottom-0 h-2 w-2 rounded-full bg-teal-500"
            style={{ animationDelay: "0.3s" }}
          />
        </>
      )}
      <img
        src={frames[frameIndex]}
        alt={mode === "loading" ? "Tuno cargando" : "Tuno celebrando"}
        className={`${sizeClass} ${
          mode === "loading" ? "animate-tuno-loading" : "animate-tuno-celebrate"
        } rounded-full border border-teal-600/25 bg-white object-cover shadow-xs`}
      />
    </div>
  );
}
