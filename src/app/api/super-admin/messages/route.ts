import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const sendSuperAdminMessageSchema = z.object({
  tenantId: z.string().uuid().or(z.literal("ALL")),
  senderName: z.string().trim().min(2).max(120).optional(),
  senderContact: z.string().trim().min(2).max(120).optional(),
  message: z.string().trim().min(3, "Escribe el mensaje o alerta.").max(1500),
  suspendTenant: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireSuperAdmin();

    const messages = await prisma.storeMessage.findMany({
      include: {
        tenant: { select: { id: true, name: true, slug: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ messages }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = sendSuperAdminMessageSchema.parse(rawBody);
    const senderName = parsed.senderName || "Super Admin · TUNA";
    const senderContact = parsed.senderContact || "Alerta del Sistema";

    if (parsed.tenantId === "ALL") {
      const tenants = await prisma.tenant.findMany({ select: { id: true } });
      if (tenants.length > 0) {
        await prisma.storeMessage.createMany({
          data: tenants.map((t) => ({
            tenantId: t.id,
            senderName,
            senderContact,
            message: parsed.message,
          })),
        });
      }
      return NextResponse.json({ sentCount: tenants.length }, { status: 201 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: parsed.tenantId },
      select: { id: true },
    });
    if (!tenant) {
      throw new AppError(404, "NOT_FOUND", "Tienda no encontrada.");
    }

    const created = await prisma.$transaction(async (tx) => {
      if (parsed.suspendTenant) {
        await tx.tenant.update({
          where: { id: tenant.id },
          data: { status: "SUSPENDED" },
        });
      }

      return tx.storeMessage.create({
        data: {
          tenantId: tenant.id,
          senderName,
          senderContact,
          message: parsed.message,
        },
      });
    });

    return NextResponse.json({ message: created, sentCount: 1 }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
