import type {
  Country,
  Currency,
  ExchangeRateSource,
  FontFamily,
  IdType,
  InventoryReason,
  ModuleKey,
  OrderExchangeRateSource,
  OrderStatus,
  PalettePreset,
  Rubro,
  StoreMemberRole,
  TenantStatus,
  WhatsappMessageMode,
} from "@prisma/client";
import type { ErrorCode, ErrorEnvelope } from "@/lib/http/errors";

export type {
  Country,
  Currency,
  ExchangeRateSource,
  FontFamily,
  IdType,
  InventoryReason,
  ModuleKey,
  OrderExchangeRateSource,
  OrderStatus,
  PalettePreset,
  Rubro,
  StoreMemberRole,
  TenantStatus,
  WhatsappMessageMode,
};

export type ApiErrorCode = ErrorCode;
export type ApiErrorEnvelope = ErrorEnvelope;

export interface BcvRateSnapshot {
  baseCurrency: "USD";
  quoteCurrency: "VES";
  rate: string;
  rateNumber: number;
  source: ExchangeRateSource;
  sourceUpdatedAt: string | null;
  fetchedAt: string;
  isStale: boolean;
}

export interface StoreThemeTokens {
  logoAssetId: string | null;
  logoUrl: string | null;
  palettePreset: PalettePreset;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: FontFamily;
  heroTitle: string | null;
  heroSubtitle: string | null;
  heroCtaText: string | null;
  heroBannerAssetId: string | null;
  heroBannerUrl: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  contactAddress: string | null;
  instagramHandle: string | null;
}

export type VariantAttributes = Record<string, string>;

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantName: string;
  sku: string;
  unitPrice: number;
  qty: number;
  imageUrl: string | null;
  attributes: VariantAttributes;
}

export interface TenantPublicSummary {
  id: string;
  slug: string;
  name: string;
  country: Country;
  currency: Currency;
  secondaryCurrency: Currency | null;
  rubro: Rubro;
  status: TenantStatus;
  whatsappPhone: string;
  whatsappMessageMode: WhatsappMessageMode;
}

export interface TenantSessionContext {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  memberRole: StoreMemberRole;
  impersonatedBy: string | null;
}

export interface OrderItemDto {
  id: string;
  productId: string | null;
  variantId: string | null;
  productNameSnapshot: string;
  variantNameSnapshot: string;
  skuSnapshot: string;
  attributesSnapshot: VariantAttributes | null;
  unitPriceSnapshot: string;
  requestedQty: number;
  confirmedQty: number;
  lineTotal: string;
}

export interface OrderSummaryDto {
  id: string;
  orderNumber: number;
  orderCode: string;
  status: OrderStatus;
  customerId: string | null;
  guestName: string | null;
  guestPhone: string | null;
  guestNote: string | null;
  currency: Currency;
  secondaryCurrency: Currency | null;
  exchangeRateSnapshot: string | null;
  exchangeRateSource: OrderExchangeRateSource | null;
  requestedSubtotal: string;
  confirmedSubtotal: string;
  deliveryFee: string;
  discountAmount: string;
  totalAmount: string;
  totalSecondaryAmount: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface ReportSummaryDto {
  period: "weekly" | "monthly";
  timezone: string;
  startDate: string;
  endDate: string;
  currency: Currency;
  secondaryCurrency: Currency | null;
  ordersCount: number;
  unitsSold: number;
  grossTotal: string;
  grossSecondaryTotal: string | null;
}

export interface BulkImportRowDto {
  sku: string;
  product_slug: string;
  product_name: string;
  category_slug: string;
  category_name: string;
  description: string;
  is_active: boolean;
  is_featured: boolean;
  variant_name: string;
  price: string;
  compare_at_price: string | null;
  stock: number;
  track_stock: boolean;
  attributes: VariantAttributes;
}
