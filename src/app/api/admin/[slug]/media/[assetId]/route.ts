import { NextRequest, NextResponse } from "next/server";
import { requireTenantAccess } from "@/lib/auth/guards";
import { errorResponse } from "@/lib/http/errors";
import { deleteTenantMediaAsset } from "@/lib/media/service";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string; assetId: string }> }
) {
  try {
    const { slug, assetId } = await context.params;
    const ctx = await requireTenantAccess(slug, {
      allowedRoles: ["OWNER", "ADMIN"],
      requiredModule: "MEDIA_LIBRARY",
    });

    const result = await deleteTenantMediaAsset(ctx, assetId);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
