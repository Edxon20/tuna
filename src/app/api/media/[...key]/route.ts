import { NextRequest, NextResponse } from "next/server";
import { AppError, errorResponse } from "@/lib/http/errors";
import {
  getLocalStorageRootDir,
  getStorageDriver,
  LocalDiskStorageAdapter,
  resolveSafeMediaPath,
  StoragePathError,
} from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    if (getStorageDriver() !== "local") {
      throw new AppError(
        404,
        "NOT_FOUND",
        "El proxy local de medios no está habilitado para el driver actual."
      );
    }

    const { key } = await context.params;
    const rootDir = getLocalStorageRootDir();
    const { posixKey } = resolveSafeMediaPath(rootDir, key, request.url);

    const adapter = new LocalDiskStorageAdapter(rootDir);
    const result = await adapter.getObjectStream(posixKey);

    if (!result) {
      throw new AppError(404, "NOT_FOUND", "Media asset not found.");
    }

    const body =
      result.body instanceof Uint8Array ? new Uint8Array(result.body) : result.body;

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof AppError) {
      return errorResponse(err);
    }

    if (err instanceof StoragePathError) {
      return NextResponse.json(
        {
          error: {
            code: err.code,
            message: err.message,
          },
        },
        { status: err.statusCode }
      );
    }

    console.error("[TUNA_MEDIA_PROXY_ERROR]", err);
    return NextResponse.json(
      {
        error: {
          code: "STORAGE_ERROR",
          message: "Error al obtener el archivo multimedia.",
        },
      },
      { status: 500 }
    );
  }
}
