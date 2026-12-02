import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/http/errors";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin();

    const tenantId = request.nextUrl.searchParams.get("tenantId") ?? undefined;
    const action = request.nextUrl.searchParams.get("action") ?? undefined;
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") ?? 50)));

    const logs = await prisma.auditLog.findMany({
      where: {
        ...(tenantId ? { tenantId } : {}),
        ...(action ? { action } : {}),
      },
      include: {
        tenant: { select: { slug: true, name: true } },
        actorUser: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ logs }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
