import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrRefreshBcvRate } from "@/lib/currency";
import { errorResponse, parseSearchParams } from "@/lib/http/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  refresh: z.enum(["true", "false"]).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const query = parseSearchParams(request.url, querySchema);
    const result = await getOrRefreshBcvRate({
      forceRefresh: query.refresh === "true",
      strictLive: false,
    });

    return NextResponse.json(
      {
        baseCurrency: result.baseCurrency,
        quoteCurrency: result.quoteCurrency,
        rate: result.rate,
        source: result.source,
        sourceUpdatedAt: result.sourceUpdatedAt,
        fetchedAt: result.fetchedAt,
        isStale: result.isStale,
      },
      { status: 200 }
    );
  } catch (err) {
    return errorResponse(err);
  }
}
