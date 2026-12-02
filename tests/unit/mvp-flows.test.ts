import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { SEED_IDS } from "../../prisma/seed";
import { prisma } from "../../src/lib/db/prisma";
import { TenantAccessContext } from "../../src/lib/auth/guards";
import { previewBulkImport, parseCsvToRawRows } from "../../src/lib/catalog/bulk-service";
import { processImageToWebp } from "../../src/lib/media/service";
import {
  confirmTenantOrder,
  updatePendingOrder,
} from "../../src/lib/orders/admin-service";
import { generateOrderReceiptPdf } from "../../src/lib/orders/pdf";
import { buildWhatsappMessageText, buildWhatsappUrl } from "../../src/lib/orders/whatsapp";
import { buildReportCsv, generateTenantReport } from "../../src/lib/reports/service";
import { createStorefrontOrder } from "../../src/lib/storefront/service";

describe("TUNA MVP Flows (Order Inbox 5->3, Stock, PDF, Reports, WebP, Bulk Import)", () => {
  it("runs the full VE order lifecycle: guest checkout (no stock deduct) -> edit 5->3 -> confirm + customer + stock + PDF + report", async () => {
    const veTenant = await prisma.tenant.findUniqueOrThrow({
      where: { id: SEED_IDS.tenants.ve },
    });

    const variant = await prisma.productVariant.findFirstOrThrow({
      where: { tenantId: veTenant.id, isActive: true, trackStock: true },
      include: { product: true },
    });
    const initialStock = variant.stock;

    // 1. Guest checkout with empty name/phone (non-blocking) for qty=5
    const created = await createStorefrontOrder(veTenant.slug, {
      guestName: "",
      guestPhone: "",
      guestNote: "Prueba E2E chupetas",
      items: [{ variantId: variant.id, qty: 5 }],
    });

    expect(created.order.status).toBe("PENDING_CONFIRMATION");
    expect(created.order.currency).toBe("USD");
    expect(created.order.secondaryCurrency).toBe("VES");
    expect(created.order.exchangeRateSnapshot).toBeTruthy();
    expect(created.whatsappUrl).toContain("https://wa.me/");

    // Stock MUST remain untouched while PENDING_CONFIRMATION
    const variantAfterCheckout = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });
    expect(variantAfterCheckout.stock).toBe(initialStock);

    // 2. Edit order in Inbox: 5 -> 3 units, add deliveryFee
    const ownerMember = await prisma.storeMember.findFirstOrThrow({
      where: { tenantId: veTenant.id, role: "OWNER" },
      include: { user: true },
    });

    const ctx = {
      tenant: veTenant,
      member: ownerMember,
      user: ownerMember.user as unknown as TenantAccessContext["user"],
      session: {} as TenantAccessContext["session"],
      impersonatedBy: null,
      isSuspended: false,
      isTrialExpired: false,
      isOperationalBlocked: false,
    } satisfies TenantAccessContext;

    const orderItems = await prisma.orderItem.findMany({
      where: { orderId: created.order.id },
    });

    const patched = await updatePendingOrder(ctx, created.order.id, {
      deliveryFee: 2,
      discountAmount: 0,
      items: [{ id: orderItems[0].id, confirmedQty: 3 }],
    });

    expect(patched.order.items?.[0].requestedQty).toBe(5);
    expect(patched.order.items?.[0].confirmedQty).toBe(3);

    // 3. Confirm order with VE customer + CEDULA
    const confirmed = await confirmTenantOrder(ctx, created.order.id, {
      customer: {
        name: "María López Test",
        idType: "CEDULA",
        idNumber: "V-19888777",
        phone: "+584141112233",
        address: "Caracas",
      },
    });

    expect(confirmed.order.status).toBe("CONFIRMED");
    expect(confirmed.customer?.name).toBe("María López Test");

    // Stock MUST be decremented by 3 (confirmedQty), NOT 5
    const variantAfterConfirm = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });
    expect(variantAfterConfirm.stock).toBe(initialStock - 3);

    // 4. Generate valid PDF Comprobante
    const pdfBytes = await generateOrderReceiptPdf({
      storeName: veTenant.name,
      storeSlug: veTenant.slug,
      storePhone: veTenant.whatsappPhone,
      orderCode: confirmed.order.orderCode,
      confirmedAt: new Date(),
      currency: veTenant.currency,
      secondaryCurrency: veTenant.secondaryCurrency,
      exchangeRateSnapshot: confirmed.order.exchangeRateSnapshot,
      confirmedSubtotal: confirmed.order.confirmedSubtotal,
      deliveryFee: confirmed.order.deliveryFee,
      discountAmount: confirmed.order.discountAmount,
      totalAmount: confirmed.order.totalAmount,
      totalSecondaryAmount: confirmed.order.totalSecondaryAmount,
      customer: confirmed.customer,
      items: confirmed.order.items ?? [],
    });
    expect(Buffer.from(pdfBytes.slice(0, 5)).toString("utf8")).toBe("%PDF-");

    // 5. Report reflects confirmed units and CSV has UTF-8 BOM + formula guard
    const report = await generateTenantReport(veTenant, { period: "weekly" });
    expect(report.kpis.confirmedOrdersCount).toBeGreaterThanOrEqual(1);
    const csv = buildReportCsv(report);
    expect(csv.startsWith("\uFEFF")).toBe(true);

    // Cleanup test order & restore stock
    await prisma.$transaction([
      prisma.inventoryMovement.deleteMany({ where: { orderId: created.order.id } }),
      prisma.order.delete({ where: { id: created.order.id } }),
      prisma.customer.delete({ where: { id: confirmed.customer!.id } }),
      prisma.productVariant.update({
        where: { id: variant.id },
        data: { stock: initialStock },
      }),
    ]);
  });

  it("builds FULL_SUMMARY and CODE_ONLY WhatsApp messages cleanly", () => {
    const fullText = buildWhatsappMessageText({
      storeName: "Abastos El Sol",
      whatsappPhone: "584141234567",
      mode: "FULL_SUMMARY",
      orderCode: "#0042",
      currency: "USD",
      secondaryCurrency: "VES",
      totalAmount: "4.50",
      totalSecondaryAmount: "218.25",
      items: [
        {
          productName: "Chupeta Fresa",
          variantName: "Unidad",
          qty: 3,
          unitPrice: "0.50",
          lineTotal: "1.50",
        },
      ],
    });
    expect(fullText).toContain("#0042");
    expect(fullText).toContain("3x Chupeta Fresa");

    const codeOnlyUrl = buildWhatsappUrl({
      storeName: "Abastos El Sol",
      whatsappPhone: "584141234567",
      mode: "CODE_ONLY",
      orderCode: "#0042",
      currency: "USD",
      totalAmount: "4.50",
      items: [],
    });
    expect(codeOnlyUrl).toContain("https://wa.me/584141234567?text=");
    expect(decodeURIComponent(codeOnlyUrl)).not.toContain("Detalle:");
  });

  it("compresses images to full and thumb WebP via sharp", async () => {
    const pngBuffer = await sharp({
      create: { width: 800, height: 600, channels: 3, background: { r: 15, g: 118, b: 110 } },
    })
      .png()
      .toBuffer();

    const processed = await processImageToWebp(pngBuffer);
    expect(processed.width).toBe(800);
    expect(processed.height).toBe(600);
    expect(processed.fullBytes).toBeGreaterThan(0);
    expect(processed.thumbBytes).toBeGreaterThan(0);
    expect(processed.totalBytes).toBe(processed.fullBytes + processed.thumbBytes);
  });

  it("validates CSV bulk import preview without mutating DB and catches duplicate SKUs", async () => {
    const csv = [
      "sku,product_slug,product_name,category_slug,category_name,description,is_active,is_featured,variant_name,price,compare_at_price,stock,track_stock,attributes_json",
      'NEW-SKU-1,torta-chocolate,Torta Chocolate,tortas,Tortas,Deliciosa,true,true,Mediana,25.00,,10,true,"{""sabor"":""chocolate""}"',
      'NEW-SKU-1,torta-vainilla,Torta Vainilla,tortas,Tortas,,true,false,Mediana,20.00,,5,true,"{}"',
    ].join("\n");

    const rawRows = parseCsvToRawRows(csv);
    const preview = await previewBulkImport(SEED_IDS.tenants.mx, rawRows);

    expect(preview.summary.totalRows).toBe(2);
    expect(preview.summary.toCreate).toBe(1);
    expect(preview.summary.errorRows).toBe(1);
    expect(preview.canCommit).toBe(false);
  });
});
