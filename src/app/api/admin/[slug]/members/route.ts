import { StoreMemberRole } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

const addMemberSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128).optional(),
  role: z.enum(["OWNER", "ADMIN", "STAFF"]).default("STAFF"),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      allowSuspendedRead: true,
    });

    const members = await prisma.storeMember.findMany({
      where: { tenantId: ctx.tenant.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ members }, { status: 200 });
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

    const parsed = addMemberSchema.parse(rawBody);
    if (ctx.member.role === "ADMIN" && parsed.role !== "STAFF") {
      throw new AppError(
        403,
        "ROLE_INSUFFICIENT",
        "Un Administrador solo puede invitar miembros con rol STAFF."
      );
    }

    const member = await prisma.$transaction(async (tx) => {
      let user = await tx.user.findUnique({
        where: { email: parsed.email },
      });

      if (!user) {
        if (!parsed.password) {
          throw new AppError(
            422,
            "VALIDATION_ERROR",
            "Debes asignar una contraseña inicial para el nuevo usuario."
          );
        }
        const passwordHash = await hashPassword(parsed.password);
        user = await tx.user.create({
          data: {
            name: parsed.name,
            email: parsed.email,
            role: "user",
            emailVerified: true,
            banned: false,
          },
        });
        await tx.account.create({
          data: {
            providerId: "credential",
            accountId: user.id,
            userId: user.id,
            password: passwordHash,
          },
        });
      }

      const existingMember = await tx.storeMember.findUnique({
        where: { tenantId_userId: { tenantId: ctx.tenant.id, userId: user.id } },
      });
      if (existingMember) {
        throw new AppError(409, "CONFLICT", "Este usuario ya es miembro de la tienda.");
      }

      return tx.storeMember.create({
        data: {
          tenantId: ctx.tenant.id,
          userId: user.id,
          role: parsed.role as StoreMemberRole,
          isActive: true,
        },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      });
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
