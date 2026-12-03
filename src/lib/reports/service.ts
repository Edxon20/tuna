import { Currency, Prisma } from "@prisma/client";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import writeXlsxFile from "write-excel-file/node";
import { z } from "zod";
import { getCountryConfig } from "@/lib/currency/countries";
import { formatCurrency } from "@/lib/currency/format";
import { prisma } from "@/lib/db/prisma";

export const reportQuerySchema = z.object({
  period: z.enum(["weekly", "monthly"]).default("weekly"),
  referenceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido (YYYY-MM-DD).")
    .optional(),
});

export const reportExportQuerySchema = reportQuerySchema.extend({
  format: z.enum(["csv", "xlsx", "pdf"]).default("csv"),
});

export function neutralizeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? "" : String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvWithBom(headers: string[], rows: Array<Array<string | number | null>>): string {
  const lines = [
    headers.map(neutralizeCsvCell).join(","),
    ...rows.map((row) => row.map(neutralizeCsvCell).join(",")),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

function getDateRange(period: "weekly" | "monthly", referenceDate?: string): {
  start: Date;
  end: Date;
  startStr: string;
  endStr: string;
} {
  const base = referenceDate ? new Date(`${referenceDate}T12:00:00.000Z`) : new Date();
  if (period === "monthly") {
    const start = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1, 0, 0, 0));
    const end = new Date(
      Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0, 23, 59, 59, 999)
    );
    return {
      start,
      end,
      startStr: start.toISOString().slice(0, 10),
      endStr: end.toISOString().slice(0, 10),
    };
  }

  // Weekly: Monday..Sunday containing referenceDate
  const day = base.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + diffToMonday, 0, 0, 0)
  );
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000 - 1);
  return {
    start,
    end,
    startStr: start.toISOString().slice(0, 10),
    endStr: end.toISOString().slice(0, 10),
  };
}

export interface TenantReportResult {
  period: "weekly" | "monthly";
  range: { start: string; end: string; timezone: string };
  currency: Currency;
  kpis: {
    confirmedOrdersCount: number;
    totalRevenue: string;
    averageTicket: string;
    totalUnitsSold: number;
  };
  dailyBreakdown: Array<{
    date: string;
    ordersCount: number;
    revenue: string;
  }>;
  topProducts: Array<{
    sku: string;
    productName: string;
    variantName: string;
    unitsSold: number;
    revenue: string;
  }>;
}

export async function generateTenantReport(
  tenant: { id: string; country: "MX" | "VE"; currency: Currency },
  query: z.infer<typeof reportQuerySchema>
): Promise<TenantReportResult> {
  const { timezone } = getCountryConfig(tenant.country);
  const range = getDateRange(query.period, query.referenceDate);

  const orders = await prisma.order.findMany({
    where: {
      tenantId: tenant.id,
      status: "CONFIRMED",
      confirmedAt: {
        gte: range.start,
        lte: range.end,
      },
    },
    include: {
      items: true,
    },
    orderBy: { confirmedAt: "asc" },
  });

  let totalRevenueDecimal = new Prisma.Decimal(0);
  let totalUnitsSold = 0;

  const dailyMap = new Map<string, { ordersCount: number; revenue: Prisma.Decimal }>();
  const productMap = new Map<
    string,
    { sku: string; productName: string; variantName: string; unitsSold: number; revenue: Prisma.Decimal }
  >();

  const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  for (const order of orders) {
    totalRevenueDecimal = totalRevenueDecimal.add(order.totalAmount);

    const dayKey = dateFormatter.format(order.confirmedAt ?? order.createdAt);
    const dayBucket = dailyMap.get(dayKey) ?? {
      ordersCount: 0,
      revenue: new Prisma.Decimal(0),
    };
    dayBucket.ordersCount += 1;
    dayBucket.revenue = dayBucket.revenue.add(order.totalAmount);
    dailyMap.set(dayKey, dayBucket);

    for (const item of order.items) {
      if (item.confirmedQty <= 0) continue;
      totalUnitsSold += item.confirmedQty;
      const key = `${item.skuSnapshot}::${item.productNameSnapshot}::${item.variantNameSnapshot}`;
      const existing = productMap.get(key) ?? {
        sku: item.skuSnapshot,
        productName: item.productNameSnapshot,
        variantName: item.variantNameSnapshot,
        unitsSold: 0,
        revenue: new Prisma.Decimal(0),
      };
      existing.unitsSold += item.confirmedQty;
      existing.revenue = existing.revenue.add(item.lineTotal);
      productMap.set(key, existing);
    }
  }

  const confirmedOrdersCount = orders.length;
  const averageTicket =
    confirmedOrdersCount > 0
      ? totalRevenueDecimal.div(confirmedOrdersCount).toDecimalPlaces(2).toFixed(2)
      : "0.00";

  const dailyBreakdown = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, bucket]) => ({
      date,
      ordersCount: bucket.ordersCount,
      revenue: bucket.revenue.toDecimalPlaces(2).toFixed(2),
    }));

  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue.comparedTo(a.revenue))
    .slice(0, 25)
    .map((p) => ({
      sku: p.sku,
      productName: p.productName,
      variantName: p.variantName,
      unitsSold: p.unitsSold,
      revenue: p.revenue.toDecimalPlaces(2).toFixed(2),
    }));

  return {
    period: query.period,
    range: {
      start: range.startStr,
      end: range.endStr,
      timezone,
    },
    currency: tenant.currency,
    kpis: {
      confirmedOrdersCount,
      totalRevenue: totalRevenueDecimal.toDecimalPlaces(2).toFixed(2),
      averageTicket,
      totalUnitsSold,
    },
    dailyBreakdown,
    topProducts,
  };
}

export function buildReportCsv(report: TenantReportResult): string {
  const headers = [
    "SKU",
    "Producto",
    "Variante",
    "Unidades Vendidas",
    `Ingresos (${report.currency})`,
  ];
  const rows = report.topProducts.map((p) => [
    p.sku,
    p.productName,
    p.variantName,
    p.unitsSold,
    p.revenue,
  ]);
  return buildCsvWithBom(headers, rows);
}

export async function buildReportXlsx(report: TenantReportResult): Promise<Buffer> {
  const rows = [
    [
      { value: "SKU", fontWeight: "bold" as const },
      { value: "Producto", fontWeight: "bold" as const },
      { value: "Variante", fontWeight: "bold" as const },
      { value: "Unidades Vendidas", fontWeight: "bold" as const },
      { value: `Ingresos (${report.currency})`, fontWeight: "bold" as const },
    ],
    ...report.topProducts.map((p) => [
      { value: p.sku },
      { value: p.productName },
      { value: p.variantName },
      { value: p.unitsSold, type: Number },
      { value: Number(p.revenue), type: Number },
    ]),
  ];

  const buffer = await writeXlsxFile(rows as never, { buffer: true } as never);
  return Buffer.from(buffer as unknown as ArrayBuffer);
}

export async function buildReportPdf(
  storeName: string,
  report: TenantReportResult
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 44;
  let y = 790;
  const draw = (text: string, x: number, yPos: number, size = 10, bold = false) => {
    page.drawText(text.replace(/[^\x20-\x7E\xA0-\xFF]/g, " "), {
      x,
      y: yPos,
      size,
      font: bold ? fontBold : fontRegular,
      color: rgb(0.08, 0.1, 0.16),
    });
  };

  draw(`Reporte ${report.period === "weekly" ? "Semanal" : "Mensual"} — ${storeName}`, margin, y, 16, true);
  y -= 18;
  draw(`Rango: ${report.range.start} al ${report.range.end} (${report.range.timezone})`, margin, y, 9);
  y -= 24;

  draw(`Pedidos confirmados: ${report.kpis.confirmedOrdersCount}`, margin, y, 11, true);
  draw(
    `Ingresos totales: ${formatCurrency(report.kpis.totalRevenue, report.currency)}`,
    margin + 220,
    y,
    11,
    true
  );
  y -= 16;
  draw(`Unidades vendidas: ${report.kpis.totalUnitsSold}`, margin, y, 10);
  draw(
    `Ticket promedio: ${formatCurrency(report.kpis.averageTicket, report.currency)}`,
    margin + 220,
    y,
    10
  );

  y -= 28;
  draw("Top Productos Vendidos", margin, y, 12, true);
  y -= 18;
  draw("SKU", margin, y, 9, true);
  draw("Producto", margin + 90, y, 9, true);
  draw("Cant.", margin + 360, y, 9, true);
  draw("Ingresos", margin + 430, y, 9, true);
  y -= 15;

  for (const prod of report.topProducts.slice(0, 30)) {
    if (y < 60) break;
    draw(prod.sku.slice(0, 14), margin, y, 9);
    draw(`${prod.productName} (${prod.variantName})`.slice(0, 44), margin + 90, y, 9);
    draw(String(prod.unitsSold), margin + 360, y, 9);
    draw(formatCurrency(prod.revenue, report.currency), margin + 430, y, 9);
    y -= 15;
  }

  return pdfDoc.save();
}
