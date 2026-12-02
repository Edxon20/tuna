import type { Country, Currency, IdType } from "@prisma/client";

export interface CountryConfig {
  country: Country;
  currency: Extract<Currency, "MXN" | "USD">;
  secondaryCurrency: Extract<Currency, "VES"> | null;
  timezone: string;
  phonePrefix: "+52" | "+58";
  allowedIdTypes: readonly IdType[];
}

export const COUNTRY_CONFIG: Record<Country, CountryConfig> = {
  MX: {
    country: "MX",
    currency: "MXN",
    secondaryCurrency: null,
    timezone: "America/Mexico_City",
    phonePrefix: "+52",
    allowedIdTypes: ["RFC", "CURP", "OTHER"] as const,
  },
  VE: {
    country: "VE",
    currency: "USD",
    secondaryCurrency: "VES",
    timezone: "America/Caracas",
    phonePrefix: "+58",
    allowedIdTypes: ["CEDULA", "RIF", "PASAPORTE"] as const,
  },
};

export function getCountryConfig(country: Country): CountryConfig {
  return COUNTRY_CONFIG[country];
}

export function isIdTypeAllowedForCountry(country: Country, idType: IdType): boolean {
  return COUNTRY_CONFIG[country].allowedIdTypes.includes(idType);
}
