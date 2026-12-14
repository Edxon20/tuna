import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

export default function StorefrontLoading() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <div className="border-b border-slate-200 px-4 py-3 sm:px-6 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <Skeleton className="h-5 w-36" />
          </div>
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>

      <div className="border-b border-slate-200 bg-slate-100 px-4 py-12 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-6xl space-y-4">
          <Skeleton className="h-9 w-64 sm:w-96" />
          <Skeleton className="h-4 w-80 max-w-full" />
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-10 w-36 rounded-lg" />
            <Skeleton className="h-10 w-32 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-teal-600/20 bg-teal-50/50 px-4 py-3 dark:border-teal-800/50 dark:bg-teal-950/20">
          <TunoAnimated mode="loading" size="sm" />
          <span className="text-sm font-semibold text-teal-800 dark:text-teal-200">
            Tuno está cargando la tienda...
          </span>
        </div>
        <Skeleton className="mb-4 h-6 w-44" />
        <div className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="p-3">
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-2.5 p-4">
                <Skeleton className="h-4 w-20 rounded-full" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <div className="flex items-center justify-between pt-2">
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-8 w-24 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
