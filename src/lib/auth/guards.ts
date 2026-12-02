import { ModuleKey, StoreMember, StoreMemberRole, Tenant } from "@prisma/client";
import { headers } from "next/headers";
import { auth, AuthSession } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { AppError } from "@/lib/http/errors";

export interface SessionContext {
  session: AuthSession["session"];
  user: AuthSession["user"];
  impersonatedBy: string | null;
}

export interface TenantResolution {
  tenant: Tenant;
  isSuspended: boolean;
  isTrialExpired: boolean;
  isOperationalBlocked: boolean;
}

export interface TenantAccessContext extends SessionContext, TenantResolution {
  member: StoreMember;
}

export interface RequireTenantAccessOptions {
  allowedRoles: StoreMemberRole[];
  requiredModule?: ModuleKey;
  allowSuspendedRead?: boolean;
}

export function isUserActivelyBanned(user: {
  banned?: boolean | null;
  banExpires?: Date | string | null;
}): boolean {
  if (!user.banned) return false;
  if (!user.banExpires) return true;
  const expiresAt =
    user.banExpires instanceof Date ? user.banExpires : new Date(user.banExpires);
  return expiresAt.getTime() > Date.now();
}

export function evaluateTenantOperationalStatus(
  tenant: Pick<Tenant, "status" | "trialEndsAt">,
  now: Date = new Date()
): {
  isSuspended: boolean;
  isTrialExpired: boolean;
  isOperationalBlocked: boolean;
} {
  const isSuspended = tenant.status === "SUSPENDED";
  const isTrialExpired =
    tenant.status === "TRIAL" &&
    tenant.trialEndsAt !== null &&
    tenant.trialEndsAt.getTime() < now.getTime();
  return {
    isSuspended,
    isTrialExpired,
    isOperationalBlocked: isSuspended || isTrialExpired,
  };
}

export async function requireSession(
  requestHeaders?: Headers
): Promise<SessionContext> {
  const hdrs = requestHeaders ?? (await headers());
  const sessionData = await auth.api.getSession({ headers: hdrs });

  if (!sessionData || !sessionData.user || !sessionData.session) {
    throw new AppError(401, "UNAUTHORIZED", "Debes iniciar sesión para continuar.");
  }

  if (isUserActivelyBanned(sessionData.user)) {
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "Tu cuenta ha sido suspendida por el administrador de la plataforma."
    );
  }

  const impersonatedBy =
    (sessionData.session as { impersonatedBy?: string | null }).impersonatedBy ?? null;

  return {
    session: sessionData.session,
    user: sessionData.user,
    impersonatedBy,
  };
}

export async function requireSuperAdmin(
  options: { allowWhileImpersonating?: boolean; headers?: Headers } = {}
): Promise<SessionContext> {
  const { allowWhileImpersonating = false, headers: requestHeaders } = options;
  const ctx = await requireSession(requestHeaders);

  if (ctx.impersonatedBy && !allowWhileImpersonating) {
    throw new AppError(
      403,
      "IMPERSONATION_RESTRICTED",
      "Esta acción de Super Admin está bloqueada mientras exista una sesión de impersonación activa."
    );
  }

  if (ctx.user.role !== "admin") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Acceso exclusivo para administradores de plataforma."
    );
  }

  return ctx;
}

export async function resolveTenantContext(
  slug: string,
  options: { allowBlocked?: boolean; now?: Date } = {}
): Promise<TenantResolution> {
  const normalizedSlug = slug.trim().toLowerCase();
  const tenant = await prisma.tenant.findUnique({
    where: { slug: normalizedSlug },
  });

  if (!tenant) {
    throw new AppError(404, "TENANT_NOT_FOUND", "La tienda solicitada no existe.");
  }

  const statusEval = evaluateTenantOperationalStatus(tenant, options.now);

  if (statusEval.isOperationalBlocked && !options.allowBlocked) {
    throw new AppError(
      403,
      "TENANT_SUSPENDED",
      statusEval.isTrialExpired
        ? "El período de prueba de esta tienda ha expirado."
        : "Esta tienda se encuentra temporalmente suspendida.",
      {
        status: tenant.status,
        reason: statusEval.isTrialExpired ? "TRIAL_EXPIRED" : "SUSPENDED",
        trialEndsAt: tenant.trialEndsAt?.toISOString() ?? null,
      }
    );
  }

  return { tenant, ...statusEval };
}

export function assertTenantScope(
  resourceTenantId: string,
  expectedTenantId: string
): void {
  if (resourceTenantId !== expectedTenantId) {
    throw new AppError(404, "NOT_FOUND", "El recurso solicitado no fue encontrado.");
  }
}

export async function assertFeatureFlag(
  tenantId: string,
  moduleKey: ModuleKey
): Promise<void> {
  const flag = await prisma.storeFeatureFlag.findUnique({
    where: {
      tenantId_moduleKey: {
        tenantId,
        moduleKey,
      },
    },
  });

  if (!flag || !flag.enabled) {
    throw new AppError(
      403,
      "FEATURE_DISABLED",
      "Este módulo ha sido deshabilitado para la tienda por el administrador de plataforma.",
      { moduleKey }
    );
  }
}

export async function requireTenantMember(
  slug: string,
  requestHeaders?: Headers
): Promise<TenantAccessContext> {
  return requireTenantAccess(slug, {
    allowedRoles: ["OWNER", "ADMIN", "STAFF"],
    allowSuspendedRead: true,
    headers: requestHeaders,
  });
}

export async function requireTenantAccess(
  slug: string,
  options: RequireTenantAccessOptions & { headers?: Headers; now?: Date }
): Promise<TenantAccessContext> {
  const sessionCtx = await requireSession(options.headers);
  const tenantResolution = await resolveTenantContext(slug, {
    allowBlocked: true,
    now: options.now,
  });

  const member = await prisma.storeMember.findUnique({
    where: {
      tenantId_userId: {
        tenantId: tenantResolution.tenant.id,
        userId: sessionCtx.user.id,
      },
    },
  });

  if (!member || !member.isActive) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "No tienes membresía activa para administrar esta tienda."
    );
  }

  if (!options.allowedRoles.includes(member.role)) {
    throw new AppError(
      403,
      "ROLE_INSUFFICIENT",
      "Tu rol en esta tienda no tiene permisos para ejecutar esta operación.",
      { currentRole: member.role, requiredRoles: options.allowedRoles }
    );
  }

  if (tenantResolution.isOperationalBlocked && !options.allowSuspendedRead) {
    throw new AppError(
      403,
      "TENANT_SUSPENDED",
      tenantResolution.isTrialExpired
        ? "El período de prueba de esta tienda ha expirado. Las modificaciones están bloqueadas."
        : "Esta tienda está suspendida. Las modificaciones operativas están bloqueadas.",
      {
        status: tenantResolution.tenant.status,
        reason: tenantResolution.isTrialExpired ? "TRIAL_EXPIRED" : "SUSPENDED",
        trialEndsAt: tenantResolution.tenant.trialEndsAt?.toISOString() ?? null,
      }
    );
  }

  if (options.requiredModule) {
    await assertFeatureFlag(tenantResolution.tenant.id, options.requiredModule);
  }

  return {
    ...sessionCtx,
    ...tenantResolution,
    member,
  };
}
