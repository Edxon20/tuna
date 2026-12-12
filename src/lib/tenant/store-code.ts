import crypto from "crypto";
import { prisma } from "@/lib/db/prisma";

export function generateStoreCode(): string {
  const token = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TUNA-${token}`;
}

export async function ensureTenantStoreCode(
  tenantId: string,
  currentCode?: string | null
): Promise<string> {
  if (currentCode && currentCode.trim().length > 0) {
    return currentCode;
  }

  const nextCode = generateStoreCode();
  const updated = await prisma.tenant.update({
    where: { id: tenantId },
    data: { storeCode: nextCode },
    select: { storeCode: true },
  });
  return updated.storeCode ?? nextCode;
}
