import { Currency } from "@prisma/client";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatCurrency } from "@/lib/currency/format";

export interface ReceiptPdfInput {
  storeName: string;
  storeSlug: string;
  storePhone: string;
  storeAddress?: string | null;
  orderCode: string;
  confirmedAt: Date;
  currency: Currency;
  secondaryCurrency: Currency | null;
  exchangeRateSnapshot: string | null;
  confirmedSubtotal: string;
  deliveryFee: string;
  discountAmount: string;
  totalAmount: string;
  totalSecondaryAmount: string | null;
  customer: {
    name: string;
    idType?: string | null;
    idNumber?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
  items: Array<{
    productNameSnapshot: string;
    variantNameSnapshot: string;
    confirmedQty: number;
    unitPriceSnapshot: string;
    lineTotal: string;
  }>;
}

function sanitizePdfText(text: string): string {
  // Standard Helvetica WinAnsi encoding supports Latin-1; strip unsupported characters safely
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

export async function generateOrderReceiptPdf(input: ReceiptPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 44;
  const width = 595.28;
  let y = 795;

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    opts: { size?: number; bold?: boolean; color?: [number, number, number] } = {}
  ) => {
    const [r, g, b] = opts.color ?? [0.06, 0.09, 0.16];
    page.drawText(sanitizePdfText(text), {
      x,
      y: yPos,
      size: opts.size ?? 10,
      font: opts.bold ? fontBold : fontRegular,
      color: rgb(r, g, b),
    });
  };

  // Header
  drawText(input.storeName, margin, y, { size: 18, bold: true, color: [0.06, 0.46, 0.43] });
  drawText(`COMPROBANTE ${input.orderCode}`, width - margin - 170, y + 2, {
    size: 13,
    bold: true,
  });
  y -= 18;
  drawText(`WhatsApp: +${input.storePhone} · /${input.storeSlug}`, margin, y, {
    size: 9,
    color: [0.39, 0.45, 0.55],
  });
  drawText(`Fecha: ${input.confirmedAt.toISOString().slice(0, 16).replace("T", " ")} UTC`, width - margin - 170, y, {
    size: 9,
    color: [0.39, 0.45, 0.55],
  });

  if (input.storeAddress) {
    y -= 14;
    drawText(input.storeAddress, margin, y, { size: 9, color: [0.39, 0.45, 0.55] });
  }

  y -= 18;
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 1,
    color: rgb(0.88, 0.91, 0.94),
  });

  // Customer block
  y -= 20;
  drawText("Datos del Cliente", margin, y, { size: 11, bold: true });
  y -= 15;
  drawText(`Nombre: ${input.customer?.name ?? "Cliente"}`, margin, y, { size: 10 });
  if (input.customer?.idNumber) {
    drawText(
      `Documento: ${input.customer.idType ?? "ID"} ${input.customer.idNumber}`,
      margin + 270,
      y,
      { size: 10 }
    );
  }
  if (input.customer?.phone) {
    y -= 14;
    drawText(`Teléfono: ${input.customer.phone}`, margin, y, { size: 10 });
  }
  if (input.customer?.address) {
    y -= 14;
    drawText(`Dirección: ${input.customer.address.slice(0, 90)}`, margin, y, { size: 10 });
  }

  // Table header
  y -= 24;
  page.drawRectangle({
    x: margin,
    y: y - 5,
    width: width - margin * 2,
    height: 20,
    color: rgb(0.95, 0.97, 0.98),
  });
  drawText("Cant.", margin + 6, y + 1, { size: 9, bold: true });
  drawText("Producto / Variante", margin + 50, y + 1, { size: 9, bold: true });
  drawText("P. Unit.", width - margin - 150, y + 1, { size: 9, bold: true });
  drawText("Total", width - margin - 70, y + 1, { size: 9, bold: true });
  y -= 22;

  for (const item of input.items) {
    if (y < 120) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = 780;
    }
    const label = `${item.productNameSnapshot} (${item.variantNameSnapshot})`.slice(0, 52);
    drawText(String(item.confirmedQty), margin + 8, y, { size: 9 });
    drawText(label, margin + 50, y, { size: 9 });
    drawText(formatCurrency(item.unitPriceSnapshot, input.currency), width - margin - 150, y, {
      size: 9,
    });
    drawText(formatCurrency(item.lineTotal, input.currency), width - margin - 70, y, {
      size: 9,
    });
    y -= 17;
  }

  y -= 8;
  page.drawLine({
    start: { x: margin, y },
    end: { x: width - margin, y },
    thickness: 1,
    color: rgb(0.88, 0.91, 0.94),
  });

  // Totals
  y -= 18;
  drawText("Subtotal:", width - margin - 170, y, { size: 10 });
  drawText(formatCurrency(input.confirmedSubtotal, input.currency), width - margin - 80, y, {
    size: 10,
  });
  y -= 15;
  drawText("Delivery:", width - margin - 170, y, { size: 10 });
  drawText(formatCurrency(input.deliveryFee, input.currency), width - margin - 80, y, {
    size: 10,
  });
  y -= 15;
  drawText("Descuento:", width - margin - 170, y, { size: 10 });
  drawText(`-${formatCurrency(input.discountAmount, input.currency)}`, width - margin - 80, y, {
    size: 10,
  });
  y -= 18;
  drawText("TOTAL:", width - margin - 170, y, { size: 12, bold: true });
  drawText(formatCurrency(input.totalAmount, input.currency), width - margin - 80, y, {
    size: 12,
    bold: true,
  });

  if (input.secondaryCurrency === "VES" && input.totalSecondaryAmount) {
    y -= 16;
    drawText(
      `Equivalente (${input.exchangeRateSnapshot ? `Tasa ${Number(input.exchangeRateSnapshot).toFixed(2)}` : "Bs."}):`,
      width - margin - 210,
      y,
      { size: 9, color: [0.39, 0.45, 0.55] }
    );
    drawText(formatCurrency(input.totalSecondaryAmount, "VES"), width - margin - 80, y, {
      size: 10,
      bold: true,
      color: [0.06, 0.46, 0.43],
    });
  }

  drawText(
    "Nota de Entrega / Comprobante de Pedido (Documento no fiscal) · Generado con TUNA",
    margin,
    40,
    { size: 8, color: [0.45, 0.5, 0.58] }
  );

  return pdfDoc.save();
}
