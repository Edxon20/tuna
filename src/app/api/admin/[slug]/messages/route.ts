import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/http/errors";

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

    const messages = await prisma.storeMessage.findMany({
      where: { tenantId: ctx.tenant.id },
      orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
      take: 200,
    });

    const unreadCount = messages.filter((m) => !m.isRead).length;

    return NextResponse.json({ messages, unreadCount }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
