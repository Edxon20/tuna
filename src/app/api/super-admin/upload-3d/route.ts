import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/guards";
import { AppError, errorResponse } from "@/lib/http/errors";

const MAX_3D_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin({ allowWhileImpersonating: false });

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError(400, "VALIDATION_ERROR", "Debes adjuntar un archivo .glb o .gltf.");
    }

    if (file.size === 0 || file.size > MAX_3D_BYTES) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "El modelo 3D debe pesar menos de 25 MB."
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (ext !== ".glb" && ext !== ".gltf") {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Formato inválido. Sube un archivo .glb o .gltf."
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const outDir = path.join(process.cwd(), "public", "uploads", "models-3d");
    await fs.mkdir(outDir, { recursive: true });

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    await fs.writeFile(path.join(outDir, filename), bytes);

    return NextResponse.json({
      url: `/uploads/models-3d/${filename}`,
      originalName: file.name,
      bytes: file.size,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
