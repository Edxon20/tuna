import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";
import { slugify } from "@/lib/validation/slug";

const createCategorySchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio.").max(80),
  slug: z.string().trim().max(96).optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN", "STAFF"],
      allowSuspendedRead: true,
    });

    const categories = await prisma.category.findMany({
      where: { tenantId: ctx.tenant.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    });

    return NextResponse.json({ categories }, { status: 200 });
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
      allowedRoles: ["OWNER", "ADMIN"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "INVALID_JSON", "JSON inválido.");
    }

    const parsed = createCategorySchema.parse(rawBody);
    const catSlug = parsed.slug ? slugify(parsed.slug) : slugify(parsed.name);
    if (!catSlug) {
      throw new AppError(422, "VALIDATION_ERROR", "No se pudo generar un slug válido.");
    }

    const category = await prisma.category.create({
      data: {
        tenantId: ctx.tenant.id,
        name: parsed.name,
        slug: catSlug,
        sortOrder: parsed.sortOrder,
        isActive: parsed.isActive,
      },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
