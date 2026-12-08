import { NextRequest, NextResponse } from "next/server";
import { isValidSlugFormat, RESERVED_SLUGS_SET } from "@/lib/validation/slug";

const RESERVED_SUBDOMAINS: ReadonlySet<string> = new Set(["www", ...RESERVED_SLUGS_SET]);

const CENTRALIZED_PLATFORM_PREFIXES = [
  "/admin",
  "/super-admin",
  "/login",
  "/crear-tienda",
  "/tienda-3d",
  "/api",
] as const;

export interface TenantHostResolution {
  mode: "root" | "subdomain" | "custom_domain";
  slug?: string;
  customDomain?: string;
}

export interface TenantRoutingDecision {
  action: "next" | "rewrite";
  mode: TenantHostResolution["mode"];
  slug?: string;
  customDomain?: string;
  rewritePathname?: string;
}

function extractHostname(hostOrDomain: string): string {
  const trimmed = hostOrDomain.trim().toLowerCase();
  if (!trimmed) return "";

  if (trimmed.startsWith("[")) {
    const closingIdx = trimmed.indexOf("]");
    if (closingIdx !== -1) {
      return trimmed.slice(1, closingIdx);
    }
  }

  return trimmed.split(":")[0] ?? "";
}

export function resolveTenantHost(
  hostHeader: string | null,
  rootDomain: string = process.env.ROOT_DOMAIN ?? "tuna.app"
): TenantHostResolution {
  if (!hostHeader) {
    return { mode: "root" };
  }

  const hostname = extractHostname(hostHeader);
  const rootHostname = extractHostname(rootDomain) || "tuna.app";

  if (
    !hostname ||
    hostname === rootHostname ||
    hostname === `www.${rootHostname}` ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1"
  ) {
    return { mode: "root" };
  }

  if (hostname.endsWith(`.${rootHostname}`)) {
    const candidate = hostname.slice(0, -(rootHostname.length + 1));
    if (
      candidate &&
      !candidate.includes(".") &&
      !RESERVED_SUBDOMAINS.has(candidate) &&
      isValidSlugFormat(candidate)
    ) {
      return { mode: "subdomain", slug: candidate };
    }
    return { mode: "root" };
  }

  return { mode: "custom_domain", customDomain: hostname };
}

function isCentralizedPlatformPath(pathname: string): boolean {
  return CENTRALIZED_PLATFORM_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function resolveTenantRouting(
  request: Pick<NextRequest, "headers" | "nextUrl">,
  options: {
    subdomainsEnabled?: boolean;
    rootDomain?: string;
  } = {}
): TenantRoutingDecision {
  const subdomainsEnabled =
    options.subdomainsEnabled ?? process.env.ENABLE_SUBDOMAIN_ROUTING === "true";

  if (!subdomainsEnabled) {
    return { action: "next", mode: "root" };
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const resolved = resolveTenantHost(host, options.rootDomain);
  const { pathname } = request.nextUrl;

  if (resolved.mode === "subdomain" && resolved.slug) {
    if (
      isCentralizedPlatformPath(pathname) ||
      pathname === `/${resolved.slug}` ||
      pathname.startsWith(`/${resolved.slug}/`)
    ) {
      return { action: "next", mode: "subdomain", slug: resolved.slug };
    }

    const rewritePathname =
      pathname === "/" ? `/${resolved.slug}` : `/${resolved.slug}${pathname}`;
    return {
      action: "rewrite",
      mode: "subdomain",
      slug: resolved.slug,
      rewritePathname,
    };
  }

  if (resolved.mode === "custom_domain" && resolved.customDomain) {
    return {
      action: "next",
      mode: "custom_domain",
      customDomain: resolved.customDomain,
    };
  }

  return { action: "next", mode: "root" };
}

export async function proxy(request: NextRequest) {
  const decision = resolveTenantRouting(request);

  if (decision.action === "rewrite" && decision.rewritePathname && decision.slug) {
    const url = request.nextUrl.clone();
    url.pathname = decision.rewritePathname;
    url.search = request.nextUrl.search;
    const response = NextResponse.rewrite(url);
    response.headers.set("x-tuna-resolved-slug", decision.slug);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
