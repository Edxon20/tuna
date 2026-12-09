import { Country, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { isIdTypeAllowedForCountry } from "@/lib/currency/countries";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const customerSchema = z.object({
  firstName: z.string().trim().min(2, "El nombre es obligatorio.").max(80).optional(),
  lastName: z.string().trim().min(2, "El apellido es obligatorio.").max(80).optional(),
  name: z.string().trim().min(2, "El nombre es obligatorio.").max(140).optional(),
  idType: z
    .enum(["CEDULA", "RIF", "RFC", "CURP", "PASAPORTE", "OTHER"])
    .nullable()
    .optional(),
  idNumber: z.string().trim().min(2, "El número de documento es obligatorio.").max(40).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  address: z.string().trim().max(500).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      requiredModule: "CUSTOMERS_CRM",
      allowSuspendedRead: true,
    });

    const q = request.nextUrl.searchParams.get("q")?.trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") ?? 25)));

    const where: Prisma.CustomerWhereInput = {
      tenantId: ctx.tenant.id,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
              { idNumber: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: { _count: { select: { orders: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ]);

    return NextResponse.json(
      {
        customers,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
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

    const parsed = customerSchema.parse(rawBody);
    if (parsed.idType && !isIdTypeAllowedForCountry(ctx.tenant.country as Country, parsed.idType)) {
      throw new AppError(
        422,
        "VALIDATION_ERROR",
        `El documento ${parsed.idType} no aplica para ${ctx.tenant.country}.`
      );
    }

    const resolvedFirst = parsed.firstName?.trim() || null;
    const resolvedLast = parsed.lastName?.trim() || null;
    const resolvedName =
      resolvedFirst && resolvedLast
        ? `${resolvedFirst} ${resolvedLast}`
        : parsed.name?.trim() || "";

    if (!resolvedName) {
      throw new AppError(422, "VALIDATION_ERROR", "Debes indicar el nombre y apellido del cliente.");
    }

    const customer = await prisma.customer.create({
      data: {
        tenantId: ctx.tenant.id,
        firstName: resolvedFirst,
        lastName: resolvedLast,
        name: resolvedName,
        idType: parsed.idType ?? null,
        idNumber: parsed.idNumber ?? null,
        phone: parsed.phone ?? null,
        email: parsed.email || null,
        address: parsed.address ?? null,
        notes: parsed.notes ?? null,
      },
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
