import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { getOrRefreshBcvRate } from "@/lib/currency/bcv";
import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/http/errors";

export async function GET() {
  try {
    await requireSuperAdmin();

    const [tenants, ordersCount, gmvGroups, storageAgg, bcv] = await Promise.all([
      prisma.tenant.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.order.count(),
      prisma.order.groupBy({
        by: ["currency"],
        where: { status: "CONFIRMED" },
        _sum: { totalAmount: true },
      }),
      prisma.tenant.aggregate({
        _sum: { storageUsedBytes: true, storageQuotaBytes: true },
      }),
      getOrRefreshBcvRate({ forceRefresh: false, strictLive: false }).catch(() => null),
    ]);

    const tenantsByStatus: Record<"TRIAL" | "ACTIVE" | "SUSPENDED", number> = {
      TRIAL: 0,
      ACTIVE: 0,
      SUSPENDED: 0,
    };
    for (const row of tenants) {
      tenantsByStatus[row.status] = row._count._all;
    }

    const gmvByCurrency: Record<string, string> = {};
    for (const g of gmvGroups) {
      gmvByCurrency[g.currency] = g._sum.totalAmount?.toString() ?? "0.00";
    }

    return NextResponse.json(
      {
        tenantsByStatus,
        ordersCount,
        gmvByCurrency,
        platformStorage: {
          usedBytes: Number(storageAgg._sum.storageUsedBytes ?? BigInt(0)),
          quotaBytes: Number(storageAgg._sum.storageQuotaBytes ?? BigInt(0)),
        },
        bcv,
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
