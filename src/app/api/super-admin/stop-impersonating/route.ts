import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { writeAuditLog } from "@/lib/auth/audit";
import { requireSession } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { AppError, errorResponse } from "@/lib/http/errors";

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireSession(request.headers);
    if (!ctx.impersonatedBy) {
      throw new AppError(400, "BAD_REQUEST", "No hay una sesión de impersonación activa.");
    }

    await auth.api.stopImpersonating({
      headers: request.headers,
    });

    await writeAuditLog(prisma, {
      actorUserId: ctx.impersonatedBy,
      impersonatedByUserId: ctx.impersonatedBy,
      targetUserId: ctx.user.id,
      action: "IMPERSONATION_STOP",
      entityType: "Session",
    });

    return NextResponse.json(
      { ok: true, redirectUrl: "/super-admin/tiendas" },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
