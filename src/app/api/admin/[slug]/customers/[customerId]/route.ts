import { Country } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { isIdTypeAllowedForCountry } from "@/lib/currency/countries";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const patchCustomerSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  idType: z
    .enum(["CEDULA", "RIF", "RFC", "CURP", "PASAPORTE", "OTHER"])
    .nullable()
    .optional(),
  idNumber: z.string().trim().max(40).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  address: z.string().trim().max(500).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; customerId: string }> }
) {
  try {
    const { slug, customerId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      requiredModule: "CUSTOMERS_CRM",
      allowSuspendedRead: true,
    });

    const customer = await prisma.customer.findFirst({
      where: { id: customerId, tenantId: ctx.tenant.id },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            orderCode: true,
            status: true,
            totalAmount: true,
            currency: true,
            createdAt: true,
          },
        },
      },
    });

    if (!customer) {
      throw new AppError(404, "NOT_FOUND", "Cliente no encontrado.");
    }

    return NextResponse.json(
      {
        customer,
        recentOrders: customer.orders.map((o) => ({
          ...o,
          totalAmount: o.totalAmount.toString(),
          createdAt: o.createdAt.toISOString(),
        })),
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; customerId: string }> }
) {
  try {
    const { slug, customerId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      requiredModule: "CUSTOMERS_CRM",
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = patchCustomerSchema.parse(rawBody);
    if (parsed.idType && !isIdTypeAllowedForCountry(ctx.tenant.country as Country, parsed.idType)) {
      throw new AppError(422, "VALIDATION_ERROR", "Tipo de documento inválido para el país.");
    }

    const existing = await prisma.customer.findFirst({
      where: { id: customerId, tenantId: ctx.tenant.id },
    });
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Cliente no encontrado.");
    }

    const customer = await prisma.customer.update({
      where: { id: existing.id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.idType !== undefined ? { idType: parsed.idType } : {}),
        ...(parsed.idNumber !== undefined ? { idNumber: parsed.idNumber } : {}),
        ...(parsed.phone !== undefined ? { phone: parsed.phone } : {}),
        ...(parsed.email !== undefined ? { email: parsed.email || null } : {}),
        ...(parsed.address !== undefined ? { address: parsed.address } : {}),
        ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
      },
    });

    return NextResponse.json({ customer }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; customerId: string }> }
) {
  try {
    const { slug, customerId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      requiredModule: "CUSTOMERS_CRM",
    });

    const deleted = await prisma.customer.deleteMany({
      where: { id: customerId, tenantId: ctx.tenant.id },
    });
    if (deleted.count === 0) {
      throw new AppError(404, "NOT_FOUND", "Cliente no encontrado.");
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
