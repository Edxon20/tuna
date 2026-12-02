import { NextResponse } from "next/server";
import { writeAuditLog } from "@/lib/auth/audit";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { getOrRefreshBcvRate } from "@/lib/currency/bcv";
import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/http/errors";

export async function POST() {
  try {
    const ctx = await requireSuperAdmin();
    const rate = await getOrRefreshBcvRate({ forceRefresh: true, strictLive: true });

    await writeAuditLog(prisma, {
      actorUserId: ctx.user.id,
      action: "BCV_MANUAL_SYNC",
      entityType: "ExchangeRate",
      metadata: {
        rate: rate.rate,
        source: rate.source,
      },
    });

    return NextResponse.json({ bcv: rate }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
