import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveTenantContext } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const createMessageSchema = z.object({
  senderName: z.string().trim().min(2, "Ingresa tu nombre.").max(120),
  senderContact: z.string().trim().min(3, "Ingresa tu teléfono, WhatsApp o correo.").max(120),
  message: z.string().trim().min(4, "Escribe un mensaje para la tienda.").max(1500),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { tenant } = await resolveTenantContext(slug, { allowBlocked: false });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = createMessageSchema.parse(rawBody);

    const created = await prisma.storeMessage.create({
      data: {
        tenantId: tenant.id,
        senderName: parsed.senderName,
        senderContact: parsed.senderContact,
        message: parsed.message,
      },
    });

    return NextResponse.json({ message: created }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
