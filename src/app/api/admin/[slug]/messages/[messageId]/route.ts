import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const patchMessageSchema = z.object({
  isRead: z.boolean(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; messageId: string }> }
) {
  try {
    const { slug, messageId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchMessageSchema.parse(rawBody);

    const existing = await prisma.storeMessage.findFirst({
      where: { id: messageId, tenantId: ctx.tenant.id },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Mensaje no encontrado.");
    }

    const updated = await prisma.storeMessage.update({
      where: { id: messageId },
      data: { isRead: parsed.isRead },
    });

    return NextResponse.json({ message: updated }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; messageId: string }> }
) {
  try {
    const { slug, messageId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
    });

    const existing = await prisma.storeMessage.findFirst({
      where: { id: messageId, tenantId: ctx.tenant.id },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Mensaje no encontrado.");
    }

    await prisma.storeMessage.delete({ where: { id: messageId } });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
