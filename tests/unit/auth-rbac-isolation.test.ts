import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { writeAuditLog } from "@/lib/auth/audit";
import {
  assertFeatureFlag,
  assertTenantScope,
  requireSession,
  requireSuperAdmin,
  requireTenantAccess,
  requireTenantMember,
  resolveTenantContext,
} from "@/lib/auth/guards";
import { AppError, errorResponse } from "@/lib/http/errors";

const mockGetSession = vi.fn();
const mockTenantFindUnique = vi.fn();
const mockMemberFindUnique = vi.fn();
const mockFlagFindUnique = vi.fn();

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  },
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    tenant: {
      findUnique: (...args: unknown[]) => mockTenantFindUnique(...args),
    },
    storeMember: {
      findUnique: (...args: unknown[]) => mockMemberFindUnique(...args),
    },
    storeFeatureFlag: {
      findUnique: (...args: unknown[]) => mockFlagFindUnique(...args),
    },
  },
}));

describe("F6 Auth, 3-Level RBAC, Tenant Isolation, Trial Expiry & AuditLog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("formats AppError, ZodError, Prisma P2002/P2025, and unexpected errors into standard ErrorEnvelope", async () => {
    const appRes = errorResponse(
      new AppError(403, "FEATURE_DISABLED", "Disabled", { moduleKey: "REPORTS" })
    );
    expect(appRes.status).toBe(403);
    expect(await appRes.json()).toEqual({
      error: {
        code: "FEATURE_DISABLED",
        message: "Disabled",
        details: { moduleKey: "REPORTS" },
      },
    });

    const parsed = z.object({ slug: z.string().min(3) }).safeParse({ slug: "a" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const zodRes = errorResponse(parsed.error);
      expect(zodRes.status).toBe(422);
      const body = await zodRes.json();
      expect(body.error.code).toBe("VALIDATION_ERROR");
    }

    const p2002 = new Prisma.PrismaClientKnownRequestError("Unique", {
      code: "P2002",
      clientVersion: "7.10.1",
      meta: { target: ["slug"] },
    });
    const conflictRes = errorResponse(p2002);
    expect(conflictRes.status).toBe(409);
    expect((await conflictRes.json()).error.code).toBe("CONFLICT");

    const p2025 = new Prisma.PrismaClientKnownRequestError("Missing", {
      code: "P2025",
      clientVersion: "7.10.1",
    });
    const notFoundRes = errorResponse(p2025);
    expect(notFoundRes.status).toBe(404);
    expect((await notFoundRes.json()).error.code).toBe("NOT_FOUND");

    const p2023 = new Prisma.PrismaClientKnownRequestError("Invalid UUID", {
      code: "P2023",
      clientVersion: "7.10.1",
    });
    const badReqRes = errorResponse(p2023);
    expect(badReqRes.status).toBe(400);
    expect((await badReqRes.json()).error.code).toBe("BAD_REQUEST");
  });

  it("rejects missing sessions and actively banned users with 401 UNAUTHORIZED", async () => {
    mockGetSession.mockResolvedValueOnce(null);
    await expect(requireSession(new Headers())).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });

    mockGetSession.mockResolvedValueOnce({
      user: { id: "u1", role: "user", banned: true, banExpires: null },
      session: { id: "s1" },
    });
    await expect(requireSession(new Headers())).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });

    mockGetSession.mockResolvedValueOnce({
      user: {
        id: "u1",
        role: "user",
        banned: true,
        banExpires: new Date("2020-01-01T00:00:00Z"),
      },
      session: { id: "s1", impersonatedBy: null },
    });
    const ctx = await requireSession(new Headers());
    expect(ctx.user.id).toBe("u1");
  });

  it("enforces Super Admin role and blocks Super Admin endpoints while impersonating", async () => {
    mockGetSession.mockResolvedValueOnce({
      user: { id: "u1", role: "user", banned: false },
      session: { id: "s1", impersonatedBy: null },
    });
    await expect(
      requireSuperAdmin({ headers: new Headers() })
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    mockGetSession.mockResolvedValueOnce({
      user: { id: "sa1", role: "admin", banned: false },
      session: { id: "s1", impersonatedBy: "sa1" },
    });
    await expect(
      requireSuperAdmin({ headers: new Headers() })
    ).rejects.toMatchObject({ status: 403, code: "IMPERSONATION_RESTRICTED" });

    mockGetSession.mockResolvedValueOnce({
      user: { id: "u-owner", role: "user", banned: false },
      session: { id: "s1", impersonatedBy: "sa1" },
    });
    await expect(
      requireSuperAdmin({ headers: new Headers() })
    ).rejects.toMatchObject({ status: 403, code: "IMPERSONATION_RESTRICTED" });

    mockGetSession.mockResolvedValueOnce({
      user: { id: "sa1", role: "admin", banned: false },
      session: { id: "s1", impersonatedBy: "sa1" },
    });
    const allowed = await requireSuperAdmin({
      allowWhileImpersonating: true,
      headers: new Headers(),
    });
    expect(allowed.impersonatedBy).toBe("sa1");
  });

  it("blocks SUSPENDED and expired TRIAL tenants with 403 TENANT_SUSPENDED and proper details.reason", async () => {
    mockTenantFindUnique.mockResolvedValueOnce(null);
    await expect(resolveTenantContext("missing")).rejects.toMatchObject({
      status: 404,
      code: "TENANT_NOT_FOUND",
    });

    mockTenantFindUnique.mockResolvedValueOnce({
      id: "t1",
      slug: "suspended-shop",
      status: "SUSPENDED",
      trialEndsAt: null,
    });
    await expect(resolveTenantContext("suspended-shop")).rejects.toMatchObject({
      status: 403,
      code: "TENANT_SUSPENDED",
      details: {
        status: "SUSPENDED",
        reason: "SUSPENDED",
      },
    });

    const pastDate = new Date("2026-11-01T00:00:00.000Z");
    const nowDate = new Date("2026-12-02T00:00:00.000Z");
    mockTenantFindUnique.mockResolvedValueOnce({
      id: "t2",
      slug: "expired-trial",
      status: "TRIAL",
      trialEndsAt: pastDate,
    });
    await expect(
      resolveTenantContext("expired-trial", { now: nowDate })
    ).rejects.toMatchObject({
      status: 403,
      code: "TENANT_SUSPENDED",
      details: {
        status: "TRIAL",
        reason: "TRIAL_EXPIRED",
        trialEndsAt: pastDate.toISOString(),
      },
    });

    mockTenantFindUnique.mockResolvedValueOnce({
      id: "t3",
      slug: "active-trial",
      status: "TRIAL",
      trialEndsAt: new Date("2026-12-20T00:00:00.000Z"),
    });
    const valid = await resolveTenantContext("active-trial", { now: nowDate });
    expect(valid.isOperationalBlocked).toBe(false);
  });

  it("enforces store_members RBAC, cross-tenant 404 isolation, expired trial mutation block, and feature flags", async () => {
    const pastDate = new Date("2026-11-01T00:00:00.000Z");
    const nowDate = new Date("2026-12-02T00:00:00.000Z");

    // Non-member -> 403 FORBIDDEN
    mockGetSession.mockResolvedValueOnce({
      user: { id: "u-outsider", role: "user", banned: false },
      session: { id: "s1", impersonatedBy: null },
    });
    mockTenantFindUnique.mockResolvedValueOnce({
      id: "t1",
      slug: "despensa-barrio",
      status: "ACTIVE",
      trialEndsAt: null,
    });
    mockMemberFindUnique.mockResolvedValueOnce(null);
    await expect(
      requireTenantAccess("despensa-barrio", {
        allowedRoles: ["OWNER", "ADMIN", "STAFF"],
        headers: new Headers(),
      })
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN" });

    // STAFF attempting ADMIN/OWNER action -> 403 ROLE_INSUFFICIENT
    mockGetSession.mockResolvedValueOnce({
      user: { id: "u-staff", role: "user", banned: false },
      session: { id: "s2", impersonatedBy: null },
    });
    mockTenantFindUnique.mockResolvedValueOnce({
      id: "t1",
      slug: "despensa-barrio",
      status: "ACTIVE",
      trialEndsAt: null,
    });
    mockMemberFindUnique.mockResolvedValueOnce({
      id: "m1",
      tenantId: "t1",
      userId: "u-staff",
      role: "STAFF",
      isActive: true,
    });
    await expect(
      requireTenantAccess("despensa-barrio", {
        allowedRoles: ["OWNER", "ADMIN"],
        headers: new Headers(),
      })
    ).rejects.toMatchObject({ status: 403, code: "ROLE_INSUFFICIENT" });

    // Expired trial blocks operational tenant mutations (403 TENANT_SUSPENDED + TRIAL_EXPIRED)
    mockGetSession.mockResolvedValueOnce({
      user: { id: "u-owner", role: "user", banned: false },
      session: { id: "s3", impersonatedBy: null },
    });
    mockTenantFindUnique.mockResolvedValueOnce({
      id: "t2",
      slug: "dulce-horno",
      status: "TRIAL",
      trialEndsAt: pastDate,
    });
    mockMemberFindUnique.mockResolvedValueOnce({
      id: "m2",
      tenantId: "t2",
      userId: "u-owner",
      role: "OWNER",
      isActive: true,
    });
    await expect(
      requireTenantAccess("dulce-horno", {
        allowedRoles: ["OWNER"],
        headers: new Headers(),
        now: nowDate,
      })
    ).rejects.toMatchObject({
      status: 403,
      code: "TENANT_SUSPENDED",
      details: { reason: "TRIAL_EXPIRED" },
    });

    // allowSuspendedRead lets suspended/expired tenant member view suspension screen
    mockGetSession.mockResolvedValueOnce({
      user: { id: "u-owner", role: "user", banned: false },
      session: { id: "s4", impersonatedBy: null },
    });
    mockTenantFindUnique.mockResolvedValueOnce({
      id: "t2",
      slug: "dulce-horno",
      status: "SUSPENDED",
      trialEndsAt: null,
    });
    mockMemberFindUnique.mockResolvedValueOnce({
      id: "m2",
      tenantId: "t2",
      userId: "u-owner",
      role: "OWNER",
      isActive: true,
    });
    const readCtx = await requireTenantMember("dulce-horno", new Headers());
    expect(readCtx.isSuspended).toBe(true);

    // Feature flag disabled -> 403 FEATURE_DISABLED
    mockFlagFindUnique.mockResolvedValueOnce({ enabled: false });
    await expect(assertFeatureFlag("t1", "REPORTS")).rejects.toMatchObject({
      status: 403,
      code: "FEATURE_DISABLED",
      details: { moduleKey: "REPORTS" },
    });

    // Cross-tenant resource mismatch -> 404 NOT_FOUND
    expect(() => assertTenantScope("tenant-b", "tenant-a")).toThrowError(AppError);
    try {
      assertTenantScope("tenant-b", "tenant-a");
    } catch (err) {
      expect((err as AppError).status).toBe(404);
      expect((err as AppError).code).toBe("NOT_FOUND");
    }
  });

  it("writes AuditLog with impersonation metadata and request IP/User-Agent", async () => {
    const createMock = vi.fn().mockResolvedValueOnce({ id: "audit-1" });
    const fakeDb = {
      auditLog: { create: createMock },
    } as unknown as Parameters<typeof writeAuditLog>[0];

    const hdrs = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
      "user-agent": "Vitest/5.1",
    });

    await writeAuditLog(fakeDb, {
      tenantId: "t1",
      actorUserId: "u1",
      impersonatedByUserId: "sa1",
      action: "ORDER_CONFIRM_IMPERSONATED",
      entityType: "Order",
      entityId: "ord-1",
      metadata: { orderCode: "#0001" },
      headers: hdrs,
    });

    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tenantId: "t1",
        actorUserId: "u1",
        impersonatedByUserId: "sa1",
        action: "ORDER_CONFIRM_IMPERSONATED",
        entityType: "Order",
        entityId: "ord-1",
        ipAddress: "203.0.113.10",
        userAgent: "Vitest/5.1",
      }),
    });
  });
});
