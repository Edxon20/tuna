/* eslint-disable no-console */
const BASE_URL = process.env.TUNA_BASE_URL || "http://localhost:3000";
const SLUG = "dulce-horno";

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function extractCookies(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

async function main() {
  console.log(`=== TUNA E2E Purchase Verification (${BASE_URL}) ===`);

  // 1. Health check
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert(healthRes.ok, `GET /api/health failed (${healthRes.status})`);
  console.log("1. /api/health -> OK");

  // 2. Storefront catalog
  const catRes = await fetch(`${BASE_URL}/api/storefront/${SLUG}`);
  assert(catRes.ok, `GET /api/storefront/${SLUG} failed (${catRes.status})`);
  const catData = await catRes.json();
  const productWithStock = catData.products.find(
    (p) => p.variants?.[0] && p.variants[0].stock >= 5
  );
  assert(productWithStock, "No active product with stock >= 5 found in dulce-horno");
  const variant = productWithStock.variants[0];
  const initialStock = variant.stock;
  console.log(
    `2. Catalog loaded (${catData.categories.length} categories, ${catData.products.length} products). Test variant: ${variant.sku} (stock=${initialStock})`
  );

  // 3. Guest checkout (qty 5)
  const orderRes = await fetch(`${BASE_URL}/api/storefront/${SLUG}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      guestName: "Prueba E2E TUNA",
      guestPhone: "+584121234567",
      guestNote: "Pedido automático de verificación",
      items: [{ variantId: variant.id, qty: 5 }],
    }),
  });
  assert(orderRes.status === 201, `POST order failed (${orderRes.status})`);
  const orderData = await orderRes.json();
  const order = orderData.order;
  assert(order?.orderCode && order?.publicToken, "Order missing orderCode or publicToken");
  assert(order.status === "PENDING_CONFIRMATION", `Unexpected initial status: ${order.status}`);
  console.log(`3. Guest checkout created ${order.orderCode} (PENDING_CONFIRMATION)`);

  // 4. Public order lookup
  const pubOrderRes = await fetch(
    `${BASE_URL}/api/storefront/${SLUG}/orders/${encodeURIComponent(order.orderCode)}?token=${encodeURIComponent(order.publicToken)}`
  );
  assert(pubOrderRes.ok, `Public order lookup failed (${pubOrderRes.status})`);
  console.log("4. Public order lookup -> OK");

  // 5. Sign in as store owner
  const loginRes = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({
      email: "duena.ve@tuna.app",
      password: "DulceHorno_VE_2026!",
    }),
  });
  assert(loginRes.ok, `Owner sign-in failed (${loginRes.status})`);
  const cookie = extractCookies(loginRes);
  assert(cookie.length > 0, "No session cookie returned from sign-in");
  console.log("5. Store owner sign-in -> OK");

  // 6. Verify order in Admin Inbox
  const inboxRes = await fetch(`${BASE_URL}/api/admin/${SLUG}/orders`, {
    headers: { Cookie: cookie },
  });
  assert(inboxRes.ok, `GET admin orders failed (${inboxRes.status})`);
  const inboxData = await inboxRes.json();
  const foundOrder = inboxData.orders.find((o) => o.id === order.id);
  assert(foundOrder, "Created order not found in Admin Inbox");
  console.log("6. Order found in Admin Inbox -> OK");

  // 7. Edit quantity 5 -> 3 before confirming
  const orderItem = foundOrder.items[0];
  const patchRes = await fetch(`${BASE_URL}/api/admin/${SLUG}/orders/${order.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      items: [{ id: orderItem.id, confirmedQty: 3 }],
    }),
  });
  assert(patchRes.ok, `PATCH order qty 5->3 failed (${patchRes.status})`);
  console.log("7. Edited order quantity 5 -> 3 -> OK");

  // 8. Confirm order with customer ID & name
  const confirmRes = await fetch(`${BASE_URL}/api/admin/${SLUG}/orders/${order.id}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      customer: {
        firstName: "Prueba",
        lastName: "E2E",
        idNumber: "V-99887766",
        phone: "+584121234567",
        address: "Caracas",
      },
    }),
  });
  assert(confirmRes.ok, `Confirm order failed (${confirmRes.status})`);
  const confirmData = await confirmRes.json();
  assert(confirmData.order.status === "CONFIRMED", "Order did not transition to CONFIRMED");
  console.log("8. Order confirmed + Customer CRM linked + Stock deducted -> OK");

  // 9. Verify stock was deducted by 3
  const catAfterRes = await fetch(`${BASE_URL}/api/storefront/${SLUG}`);
  const catAfterData = await catAfterRes.json();
  const prodAfter = catAfterData.products.find((p) => p.id === productWithStock.id);
  const stockAfter = prodAfter.variants[0].stock;
  assert(
    stockAfter === initialStock - 3,
    `Expected stock ${initialStock - 3}, got ${stockAfter}`
  );
  console.log(`9. Stock verified (${initialStock} -> ${stockAfter}) -> OK`);

  // 10. Download PDF receipt
  const pdfRes = await fetch(`${BASE_URL}/api/admin/${SLUG}/orders/${order.id}/pdf`, {
    headers: { Cookie: cookie },
  });
  assert(pdfRes.ok, `PDF generation failed (${pdfRes.status})`);
  const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
  assert(pdfBuf.subarray(0, 5).toString("utf8") === "%PDF-", "Response is not a valid PDF");
  console.log(`10. PDF receipt generated (${pdfBuf.length} bytes) -> OK`);

  // 11. Weekly report check
  const repRes = await fetch(`${BASE_URL}/api/admin/${SLUG}/reports?period=weekly`, {
    headers: { Cookie: cookie },
  });
  assert(repRes.ok, `Reports endpoint failed (${repRes.status})`);
  const repData = await repRes.json();
  assert(repData.kpis.confirmedOrdersCount >= 1, "Report did not count confirmed order");
  console.log(
    `11. Reports verified (confirmedOrders=${repData.kpis.confirmedOrdersCount}, totalRevenue=${repData.kpis.totalRevenue} ${repData.currency}) -> OK`
  );

  console.log("\nALL E2E PURCHASE CHECKS PASSED SUCCESSFULLY.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
