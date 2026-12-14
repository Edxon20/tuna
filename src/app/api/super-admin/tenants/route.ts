import { Country, Prisma, TenantStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { writeAuditLog } from "@/lib/auth/audit";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { createTenantOnboarding, onboardingBodySchema } from "@/lib/onboarding/service";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin();

    const status = request.nextUrl.searchParams.get("status") as TenantStatus | null;
    const country = request.nextUrl.searchParams.get("country") as Country | null;
    const q = request.nextUrl.searchParams.get("q")?.trim();

    const where: Prisma.TenantWhereInput = {
      ...(status ? { status } : {}),
      ...(country ? { country } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const tenants = await prisma.tenant.findMany({
      where,
      include: {
        _count: { select: { orders: true, products: true, members: true } },
        featureFlags: { orderBy: { moduleKey: "asc" } },
        theme: { select: { customDesignEnabled: true, customDesignId: true, customDesignConfig: true, templatePreset: true, layoutPreset: true } },
        members: {
          where: { role: "OWNER" },
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      {
        tenants: tenants.map((t) => ({
          ...t,
          storeCode: `TUNA-${t.id.slice(0, 6).toUpperCase()}`,
          storageQuotaBytes: Number(t.storageQuotaBytes),
          storageUsedBytes: Number(t.storageUsedBytes),
          manualExchangeRate: t.manualExchangeRate?.toString() ?? null,
        })),
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}

const superAdminCreateTenantSchema = onboardingBodySchema.extend({
  ownerName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  status: z.enum(["ACTIVE", "TRIAL"]).default("ACTIVE"),
});

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireSuperAdmin();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = superAdminCreateTenantSchema.parse(rawBody);
    const created = await createTenantOnboarding(parsed);

    if (parsed.status === "ACTIVE") {
      await prisma.tenant.update({
        where: { id: created.tenant.id },
        data: { status: "ACTIVE" },
      });
    }

    await writeAuditLog(prisma, {
      tenantId: created.tenant.id,
      actorUserId: ctx.user.id,
      action: "TENANT_CREATED_BY_SUPER_ADMIN",
      entityType: "Tenant",
      entityId: created.tenant.id,
      metadata: {
        slug: created.tenant.slug,
        ownerEmail: parsed.email,
        status: parsed.status,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
