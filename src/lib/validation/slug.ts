import { z } from "zod";

export const RESERVED_SLUGS = [
  "api",
  "admin",
  "super-admin",
  "superadmin",
  "panel",
  "dashboard",
  "app",
  "auth",
  "login",
  "logout",
  "register",
  "signup",
  "crear-tienda",
  "tienda-3d",
  "onboarding",
  "media",
  "uploads",
  "assets",
  "static",
  "public",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "health",
  "t",
  "store",
  "stores",
  "tuna",
  "pricing",
  "docs",
  "legal",
  "privacy",
  "terms",
] as const;

export const RESERVED_SLUGS_SET: ReadonlySet<string> = new Set(RESERVED_SLUGS);

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MIN_LENGTH = 3;
export const SLUG_MAX_LENGTH = 48;

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS_SET.has(slug.trim().toLowerCase());
}

export function isValidSlugFormat(slug: string): boolean {
  const normalized = slug.trim().toLowerCase();
  return (
    normalized.length >= SLUG_MIN_LENGTH &&
    normalized.length <= SLUG_MAX_LENGTH &&
    SLUG_REGEX.test(normalized)
  );
}

export const slugFormatSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(SLUG_MIN_LENGTH, `El slug debe tener al menos ${SLUG_MIN_LENGTH} caracteres.`)
  .max(SLUG_MAX_LENGTH, `El slug no puede exceder ${SLUG_MAX_LENGTH} caracteres.`)
  .regex(
    SLUG_REGEX,
    "El slug solo puede contener letras minúsculas, números y guiones internos."
  );

export const slugSchema = slugFormatSchema.refine(
  (value) => !isReservedSlug(value),
  "Este slug está reservado por la plataforma."
);

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");
}

export function normalizeWhatsappDigits(raw: string, country: "MX" | "VE"): string {
  const digits = raw.replace(/\D/g, "");
  if (country === "VE") {
    if (digits.startsWith("0") && digits.length === 11) {
      return `58${digits.slice(1)}`;
    }
    if (!digits.startsWith("58") && digits.length === 10) {
      return `58${digits}`;
    }
  }
  if (country === "MX") {
    if (!digits.startsWith("52") && digits.length === 10) {
      return `52${digits}`;
    }
  }
  return digits;
}

export const whatsappDigitsSchema = z
  .string()
  .trim()
  .regex(/^\d{10,15}$/, "Teléfono WhatsApp inválido; debe contener entre 10 y 15 dígitos E.164.");

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color hexadecimal inválido (formato esperado: #RRGGBB).");

export const variantAttributesSchema = z
  .record(z.string().trim().min(1).max(40), z.string().trim().min(1).max(80))
  .default({});
