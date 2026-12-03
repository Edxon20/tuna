import { Currency, WhatsappMessageMode } from "@prisma/client";
import { formatCurrency } from "@/lib/currency/format";

export interface WhatsappOrderItemLine {
  productName: string;
  variantName: string;
  qty: number;
  unitPrice: string | number;
  lineTotal: string | number;
}

export interface BuildWhatsappMessageInput {
  storeName: string;
  whatsappPhone: string;
  mode: WhatsappMessageMode;
  orderCode: string;
  guestName?: string | null;
  guestPhone?: string | null;
  guestNote?: string | null;
  currency: Currency;
  secondaryCurrency?: Currency | null;
  totalAmount: string | number;
  totalSecondaryAmount?: string | number | null;
  items: WhatsappOrderItemLine[];
}

const MAX_WHATSAPP_ITEMS = 15;

export function buildWhatsappMessageText(input: BuildWhatsappMessageInput): string {
  if (input.mode === "CODE_ONLY") {
    const parts = [
      `Hola! Hice un pedido en ${input.storeName}`,
      `Código de pedido: ${input.orderCode}`,
    ];
    if (input.guestName) {
      parts.push(`Cliente: ${input.guestName}`);
    }
    if (input.guestPhone) {
      parts.push(`Teléfono: ${input.guestPhone}`);
    }
    return parts.join("\n");
  }

  const lines: string[] = [
    `Hola! Hice un pedido en ${input.storeName}`,
    `Código de pedido: ${input.orderCode}`,
  ];

  if (input.guestName || input.guestPhone) {
    const contact = [input.guestName, input.guestPhone].filter(Boolean).join(" · ");
    lines.push(`Cliente: ${contact}`);
  }

  lines.push("", "Detalle:");

  const visibleItems = input.items.slice(0, MAX_WHATSAPP_ITEMS);
  for (const item of visibleItems) {
    const variantSuffix =
      item.variantName && item.variantName !== "Estándar" && item.variantName !== "Unidad"
        ? ` (${item.variantName})`
        : "";
    lines.push(
      `- ${item.qty}x ${item.productName}${variantSuffix} = ${formatCurrency(item.lineTotal, input.currency)}`
    );
  }

  if (input.items.length > MAX_WHATSAPP_ITEMS) {
    lines.push(
      `...y ${input.items.length - MAX_WHATSAPP_ITEMS} producto(s) más (ver detalle con el código ${input.orderCode})`
    );
  }

  const primaryTotal = formatCurrency(input.totalAmount, input.currency);
  const secondaryTotal =
    input.secondaryCurrency === "VES" && input.totalSecondaryAmount != null
      ? ` (${formatCurrency(input.totalSecondaryAmount, "VES")})`
      : "";

  lines.push("", `Total estimado: ${primaryTotal}${secondaryTotal}`);

  if (input.guestNote) {
    lines.push(`Nota: ${input.guestNote}`);
  }

  return lines.join("\n");
}

export function buildWhatsappUrl(input: BuildWhatsappMessageInput): string {
  const digits = input.whatsappPhone.replace(/\D/g, "");
  const text = buildWhatsappMessageText(input);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
