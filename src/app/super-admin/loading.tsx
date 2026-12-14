import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { TunoAnimated } from "@/components/ui/tuno-animated";

export default function SuperAdminLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 rounded-xl border border-teal-600/20 bg-teal-50/50 px-4 py-2.5 dark:border-teal-800/50 dark:bg-teal-950/20">
        <TunoAnimated mode="loading" size="sm" />
        <span className="text-xs font-semibold text-teal-800 dark:text-teal-200">
          Tuno está cargando el panel Super Admin...
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
