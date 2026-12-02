import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import {
  normalizeWhatsappDigits,
  RESERVED_SLUGS,
  slugify,
  slugSchema,
} from "@/lib/validation/slug";
import { proxy, resolveTenantHost, resolveTenantRouting } from "@/proxy";

describe("F9 Slug Validation, WhatsApp Normalization & Phase 2 Subdomain Proxy", () => {
  it("blocks all 33 RESERVED_SLUGS from being registered as store slugs", () => {
    expect(RESERVED_SLUGS).toHaveLength(33);
    for (const reserved of RESERVED_SLUGS) {
      const parsed = slugSchema.safeParse(reserved);
      expect(parsed.success, `Expected reserved slug "${reserved}" to fail`).toBe(false);
    }
  });

  it("enforces RFC 1035 slug format (3-48 chars, lowercase alphanumeric + internal hyphens)", () => {
    expect(slugSchema.safeParse("despensa-barrio").success).toBe(true);
    expect(slugSchema.safeParse("abc").success).toBe(true);
    expect(slugSchema.safeParse("a".repeat(48)).success).toBe(true);

    expect(slugSchema.safeParse("ab").success).toBe(false);
    expect(slugSchema.safeParse("a".repeat(49)).success).toBe(false);
    expect(slugSchema.safeParse("-leading").success).toBe(false);
    expect(slugSchema.safeParse("trailing-").success).toBe(false);
    expect(slugSchema.safeParse("double--hyphen").success).toBe(false);
    expect(slugSchema.safeParse("mi_tienda").success).toBe(false);
  });

  it("slugifies Spanish accented store names cleanly and trims trailing hyphens after truncation", () => {
    expect(slugify("Pastelería Árbol de Azúcar!")).toBe("pasteleria-arbol-de-azucar");

    const boundary = slugify(`${"a".repeat(47)} bbb`);
    expect(boundary).toBe("a".repeat(47));
    expect(boundary.endsWith("-")).toBe(false);
    expect(slugSchema.safeParse(boundary).success).toBe(true);
  });

  it("normalizes MX and VE WhatsApp numbers into E.164 digits without '+'", () => {
    expect(normalizeWhatsappDigits("+52 55 1234 5678", "MX")).toBe("525512345678");
    expect(normalizeWhatsappDigits("5512345678", "MX")).toBe("525512345678");
    expect(normalizeWhatsappDigits("0414-1234567", "VE")).toBe("584141234567");
    expect(normalizeWhatsappDigits("+58 412 987 6543", "VE")).toBe("584129876543");
  });

  it("resolves host headers accurately for root, localhost, subdomains, reserved subdomains, and custom domains", () => {
    expect(resolveTenantHost("tuna.app", "tuna.app")).toEqual({ mode: "root" });
    expect(resolveTenantHost("www.tuna.app", "tuna.app")).toEqual({ mode: "root" });
    expect(resolveTenantHost("localhost:3000", "tuna.app")).toEqual({ mode: "root" });
    expect(resolveTenantHost("[::1]:3000", "tuna.app")).toEqual({ mode: "root" });

    expect(resolveTenantHost("dulce-horno.tuna.app", "tuna.app")).toEqual({
      mode: "subdomain",
      slug: "dulce-horno",
    });

    expect(resolveTenantHost("admin.tuna.app", "tuna.app")).toEqual({ mode: "root" });
    expect(resolveTenantHost("api.tuna.app", "tuna.app")).toEqual({ mode: "root" });
    expect(resolveTenantHost("a.b.tuna.app", "tuna.app")).toEqual({ mode: "root" });

    expect(resolveTenantHost("mitienda.com:443", "tuna.app")).toEqual({
      mode: "custom_domain",
      customDomain: "mitienda.com",
    });
  });

  it("operates as pass-through in Phase 1 and rewrites storefront paths in Phase 2 without double-prefixing", async () => {
    const req = new NextRequest("https://dulce-horno.tuna.app/checkout?step=1", {
      headers: { host: "dulce-horno.tuna.app" },
    });

    const phase1 = resolveTenantRouting(req, {
      subdomainsEnabled: false,
      rootDomain: "tuna.app",
    });
    expect(phase1).toEqual({ action: "next", mode: "root" });

    const phase2Rewrite = resolveTenantRouting(req, {
      subdomainsEnabled: true,
      rootDomain: "tuna.app",
    });
    expect(phase2Rewrite).toEqual({
      action: "rewrite",
      mode: "subdomain",
      slug: "dulce-horno",
      rewritePathname: "/dulce-horno/checkout",
    });

    const alreadyPrefixed = new NextRequest(
      "https://dulce-horno.tuna.app/dulce-horno/checkout",
      { headers: { host: "dulce-horno.tuna.app" } }
    );
    expect(
      resolveTenantRouting(alreadyPrefixed, {
        subdomainsEnabled: true,
        rootDomain: "tuna.app",
      })
    ).toEqual({ action: "next", mode: "subdomain", slug: "dulce-horno" });

    const adminPath = new NextRequest(
      "https://dulce-horno.tuna.app/admin/dulce-horno",
      { headers: { host: "dulce-horno.tuna.app" } }
    );
    expect(
      resolveTenantRouting(adminPath, {
        subdomainsEnabled: true,
        rootDomain: "tuna.app",
      })
    ).toEqual({ action: "next", mode: "subdomain", slug: "dulce-horno" });

    const proxyRes = await proxy(new NextRequest("http://localhost:3000/despensa-barrio"));
    expect(proxyRes.status).toBe(200);
  });
});
