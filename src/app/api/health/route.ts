import { NextResponse } from "next/server";
import { DEFAULT_BCV_CACHE_TTL_MINUTES } from "@/lib/currency";
import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/http/errors";
import { getStorageDriver } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    const latestRate = await prisma.exchangeRate.findFirst({
      where: { baseCurrency: "USD", quoteCurrency: "VES" },
      orderBy: { fetchedAt: "desc" },
    });

    const ttlRaw = Number(
      process.env.BCV_CACHE_TTL_MINUTES ?? DEFAULT_BCV_CACHE_TTL_MINUTES
    );
    const ttlMinutes =
      Number.isFinite(ttlRaw) && ttlRaw > 0 ? ttlRaw : DEFAULT_BCV_CACHE_TTL_MINUTES;
    const ttlMs = ttlMinutes * 60 * 1000;

    const bcvCache = latestRate
      ? {
          rate: Number(latestRate.rate.toString()).toFixed(6),
          source: latestRate.source,
          fetchedAt: latestRate.fetchedAt.toISOString(),
          isStale: Date.now() - latestRate.fetchedAt.getTime() >= ttlMs,
        }
      : null;

    return NextResponse.json(
      {
        ok: true,
        db: "connected",
        storageDriver: getStorageDriver(),
        bcvCache,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
