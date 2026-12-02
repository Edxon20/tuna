import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/auth";
import { writeAuditLog } from "@/lib/auth/audit";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const impersonateSchema = z.object({
  targetTenantId: z.string().uuid(),
  targetUserId: z.string().uuid().optional(),
  reason: z.string().trim().min(3, "Indica un motivo para auditoría.").max(300),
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

    const parsed = impersonateSchema.parse(rawBody);
    const tenant = await prisma.tenant.findUnique({
      where: { id: parsed.targetTenantId },
      include: {
        members: {
          where: { isActive: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!tenant) {
      throw new AppError(404, "TENANT_NOT_FOUND", "Tienda no encontrada.");
    }

    const targetMember = parsed.targetUserId
      ? tenant.members.find((m) => m.userId === parsed.targetUserId)
      : tenant.members.find((m) => m.role === "OWNER") ?? tenant.members[0];

    if (!targetMember) {
      throw new AppError(404, "NOT_FOUND", "No hay un miembro activo para impersonar en esta tienda.");
    }

    await auth.api.impersonateUser({
      body: { userId: targetMember.userId },
      headers: request.headers,
    });

    await writeAuditLog(prisma, {
      tenantId: tenant.id,
      actorUserId: ctx.user.id,
      impersonatedByUserId: ctx.user.id,
      targetUserId: targetMember.userId,
      action: "IMPERSONATION_START",
      entityType: "Tenant",
      entityId: tenant.id,
      metadata: { reason: parsed.reason },
    });

    return NextResponse.json(
      { ok: true, redirectUrl: `/admin/${tenant.slug}` },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
