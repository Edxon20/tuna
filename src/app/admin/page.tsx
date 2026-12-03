import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Store } from "lucide-react";
import { requireSession } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminStoreSelectorPage() {
  let ctx;
  try {
    ctx = await requireSession();
  } catch {
    redirect("/login?next=/admin");
  }

  const memberships = await prisma.storeMember.findMany({
    where: { userId: ctx.user.id, isActive: true },
    include: {
      tenant: {
        select: {
          id: true,
          slug: true,
          name: true,
          country: true,
          currency: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  if (memberships.length === 1) {
    redirect(`/admin/${memberships[0].tenant.slug}`);
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Tus tiendas en TUNA</h1>
            <p className="text-sm text-slate-600">
              Selecciona la tienda que deseas administrar.
            </p>
          </div>
          <Link href="/crear-tienda">
            <Button className="bg-teal-700 hover:bg-teal-800">Nueva tienda</Button>
          </Link>
        </div>

        {memberships.length === 0 ? (
          <Card>
            <CardContent className="space-y-4 py-10 text-center">
              <p className="text-slate-600">Aún no perteneces a ninguna tienda.</p>
              <Link href="/crear-tienda">
                <Button className="bg-teal-700 hover:bg-teal-800">Crear mi primera tienda</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {memberships.map((m) => (
              <Card key={m.id} className="transition hover:border-teal-600">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                      <Store className="h-4 w-4 text-teal-700" />
                      {m.tenant.name}
                    </div>
                    <Badge variant="secondary">{m.role}</Badge>
                  </div>
                  <CardDescription>
                    /{m.tenant.slug} · {m.tenant.country} ({m.tenant.currency})
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link href={`/admin/${m.tenant.slug}`}>
                    <Button variant="outline" className="w-full">
                      Entrar al panel
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
