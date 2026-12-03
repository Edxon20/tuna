import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { CreateStoreWizard } from "@/components/onboarding/create-store-wizard";
import { auth } from "@/lib/auth/auth";

export default async function CrearTiendaPage() {
  const sessionData = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);

  const sessionUser = sessionData?.user
    ? {
        id: sessionData.user.id,
        name: sessionData.user.name,
        email: sessionData.user.email,
      }
    : null;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto mb-6 max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a TUNA
        </Link>
      </div>
      <CreateStoreWizard sessionUser={sessionUser} />
    </div>
  );
}
