import { Prisma, PrismaClient } from "@prisma/client";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export type AuditAction =
  | "TENANT_ONBOARDED"
  | "IMPERSONATION_START"
  | "IMPERSONATION_STOP"
  | "TENANT_STATUS_CHANGE"
  | "TENANT_QUOTA_UPDATE"
  | "FEATURE_FLAG_TOGGLE"
  | "BCV_MANUAL_SYNC"
  | "ORDER_CONFIRMED"
  | "ORDER_CONFIRM_IMPERSONATED"
  | "BULK_IMPORT_COMMITTED"
  | "MEMBER_ADDED"
  | "MEMBER_UPDATED"
  | "MEMBER_REMOVED"
  | (string & {});

export interface WriteAuditLogInput {
  tenantId?: string | null;
  actorUserId: string;
  impersonatedByUserId?: string | null;
  targetUserId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  headers?: Headers;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export function extractRequestMeta(headers?: Headers): {
  ipAddress: string | null;
  userAgent: string | null;
} {
  if (!headers) {
    return { ipAddress: null, userAgent: null };
  }
  const forwardedFor = headers.get("x-forwarded-for");
  const ipAddress =
    forwardedFor?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    null;
  const userAgent = headers.get("user-agent") ?? null;
  return {
    ipAddress: ipAddress ? ipAddress.slice(0, 64) : null,
    userAgent,
  };
}

export async function writeAuditLog(
  db: DbClient,
  input: WriteAuditLogInput
): Promise<void> {
  const headerMeta = extractRequestMeta(input.headers);
  await db.auditLog.create({
    data: {
      tenantId: input.tenantId ?? null,
      actorUserId: input.actorUserId,
      impersonatedByUserId: input.impersonatedByUserId ?? null,
      targetUserId: input.targetUserId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      metadata: input.metadata ?? Prisma.JsonNull,
      ipAddress: input.ipAddress ?? headerMeta.ipAddress,
      userAgent: input.userAgent ?? headerMeta.userAgent,
    },
  });
}
