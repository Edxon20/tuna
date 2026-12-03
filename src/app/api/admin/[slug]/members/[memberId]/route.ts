import { StoreMemberRole } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const patchMemberSchema = z.object({
  role: z.enum(["OWNER", "ADMIN", "STAFF"]).optional(),
  isActive: z.boolean().optional(),
});

async function assertNotLastOwner(
  tenantId: string,
  targetMember: { id: string; role: StoreMemberRole; isActive: boolean },
  nextRole: StoreMemberRole,
  nextIsActive: boolean
) {
  const losingOwner =
    targetMember.role === "OWNER" &&
    targetMember.isActive &&
    (nextRole !== "OWNER" || !nextIsActive);

  if (!losingOwner) return;

  const activeOwnersCount = await prisma.storeMember.count({
    where: {
      tenantId,
      role: "OWNER",
      isActive: true,
      id: { not: targetMember.id },
    },
  });

  if (activeOwnersCount === 0) {
    throw new AppError(
      409,
      "LAST_OWNER_PROTECTED",
      "La tienda debe conservar al menos un dueño (OWNER) activo."
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; memberId: string }> }
) {
  try {
    const { slug, memberId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchMemberSchema.parse(rawBody);
    const target = await prisma.storeMember.findFirst({
      where: { id: memberId, tenantId: ctx.tenant.id },
    });

    if (!target) {
      throw new AppError(404, "NOT_FOUND", "Miembro no encontrado.");
    }

    if (ctx.member.role === "ADMIN") {
      if (target.role !== "STAFF" || (parsed.role && parsed.role !== "STAFF")) {
        throw new AppError(
          403,
          "ROLE_INSUFFICIENT",
          "Un Administrador solo puede gestionar miembros con rol STAFF."
        );
      }
    }

    const nextRole = (parsed.role ?? target.role) as StoreMemberRole;
    const nextIsActive = parsed.isActive ?? target.isActive;
    await assertNotLastOwner(ctx.tenant.id, target, nextRole, nextIsActive);

    const member = await prisma.storeMember.update({
      where: { id: target.id },
      data: { role: nextRole, isActive: nextIsActive },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return NextResponse.json({ member }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; memberId: string }> }
) {
  try {
    const { slug, memberId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER"],
    });

    const target = await prisma.storeMember.findFirst({
      where: { id: memberId, tenantId: ctx.tenant.id },
    });
    if (!target) {
      throw new AppError(404, "NOT_FOUND", "Miembro no encontrado.");
    }

    await assertNotLastOwner(ctx.tenant.id, target, "STAFF", false);
    await prisma.storeMember.delete({ where: { id: target.id } });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
