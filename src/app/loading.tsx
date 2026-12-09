import { Loader2, Store } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-4 text-[#111111] dark:bg-[#0B0C0E] dark:text-white">
      <div className="flex flex-col items-center gap-4 animate-in fade-in duration-200">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111111] text-white shadow-md dark:bg-teal-500 dark:text-black">
          <Store className="h-6 w-6 animate-pulse" />
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold opacity-80">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600 dark:text-teal-400" />
          <span>Cargando TUNA...</span>
        </div>
      </div>
    </div>
  );
}
