"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Currency, IdType, OrderStatus } from "@prisma/client";
import {
  CheckCircle2,
  FileText,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Search,
  XCircle,
} from "lucide-react";
import { PriceDisplay } from "@/components/storefront/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface InboxOrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  productNameSnapshot: string;
  variantNameSnapshot: string;
  skuSnapshot: string;
  unitPriceSnapshot: string;
  requestedQty: number;
  confirmedQty: number;
  lineTotal: string;
}

interface InboxOrder {
  id: string;
  orderCode: string;
  status: OrderStatus;
  guestName: string | null;
  guestPhone: string | null;
  guestNote: string | null;
  currency: Currency;
  secondaryCurrency: Currency | null;
  exchangeRateSnapshot: string | null;
  requestedSubtotal: string;
  confirmedSubtotal: string;
  deliveryFee: string;
  discountAmount: string;
  totalAmount: string;
  totalSecondaryAmount: string | null;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    idType: IdType | null;
    idNumber: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
  } | null;
  items: InboxOrderItem[];
}

interface CustomerOption {
  id: string;
  name: string;
  idType: IdType | null;
  idNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
}

export function InboxClient({
  slug,
  country,
  allowedIdTypes,
}: {
  slug: string;
  country: "MX" | "VE";
  allowedIdTypes: readonly IdType[];
}) {
  const [statusFilter, setStatusFilter] = useState<string>("PENDING_CONFIRMATION");
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState<InboxOrder[]>([]);
  const [counts, setCounts] = useState({
    PENDING_CONFIRMATION: 0,
    CONFIRMED: 0,
    CANCELLED: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<InboxOrder | null>(null);
  const [whatsappReplyUrl, setWhatsappReplyUrl] = useState<string | null>(null);

  const [editItems, setEditItems] = useState<
    Array<{ id: string; confirmedQty: number; label: string; requestedQty: number; unitPrice: string }>
  >([]);
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");

  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [existingCustomerId, setExistingCustomerId] = useState<string>("");
  const [custName, setCustName] = useState("");
  const [custIdType, setCustIdType] = useState<IdType>(allowedIdTypes[0] ?? "CEDULA");
  const [custIdNumber, setCustIdNumber] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custAddress, setCustAddress] = useState("");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (search.trim()) params.set("q", search.trim());
      const res = await fetch(`/api/admin/${slug}/orders?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setOrders(data.orders ?? []);
        setCounts(data.countsByStatus ?? { PENDING_CONFIRMATION: 0, CONFIRMED: 0, CANCELLED: 0 });
      }
    } finally {
      setLoading(false);
    }
  }, [slug, statusFilter, search]);

  const loadOrderDetail = useCallback(
    async (orderId: string) => {
      const res = await fetch(`/api/admin/${slug}/orders/${orderId}`);
      const data = await res.json();
      if (!res.ok) return;
      const ord: InboxOrder = data.order;
      setSelectedOrder(ord);
      setWhatsappReplyUrl(data.whatsappReplyUrl ?? null);
      setEditItems(
        ord.items.map((i) => ({
          id: i.id,
          confirmedQty: i.confirmedQty,
          requestedQty: i.requestedQty,
          unitPrice: i.unitPriceSnapshot,
          label: `${i.productNameSnapshot} (${i.variantNameSnapshot})`,
        }))
      );
      setDeliveryFee(ord.deliveryFee);
      setDiscountAmount(ord.discountAmount);
      setExistingCustomerId(ord.customer?.id ?? "");
      setCustName(ord.customer?.name ?? ord.guestName ?? "");
      setCustIdType(ord.customer?.idType ?? allowedIdTypes[0] ?? "CEDULA");
      setCustIdNumber(ord.customer?.idNumber ?? "");
      setCustPhone(ord.customer?.phone ?? ord.guestPhone ?? "");
      setCustAddress(ord.customer?.address ?? "");
    },
    [slug, allowedIdTypes]
  );

  useEffect(() => {
    const id = setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => clearTimeout(id);
  }, [loadOrders]);

  useEffect(() => {
    fetch(`/api/admin/${slug}/customers?limit=100`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.customers) setCustomers(d.customers);
      })
      .catch(() => {});
  }, [slug]);

  useEffect(() => {
    if (!selectedId) return;
    const id = setTimeout(() => {
      void loadOrderDetail(selectedId);
    }, 0);
    return () => clearTimeout(id);
  }, [selectedId, loadOrderDetail]);

  async function handleSaveEdits() {
    if (!selectedOrder) return;
    setBusy(true);
    setFeedback(null);
    try {
      const itemsPayload: Array<Record<string, unknown>> = editItems.map((i) => ({
        id: i.id,
        confirmedQty: i.confirmedQty,
      }));
      if (customName.trim() && customPrice.trim()) {
        itemsPayload.push({
          customProductName: customName.trim(),
          customUnitPrice: Number(customPrice),
          confirmedQty: 1,
        });
      }

      const res = await fetch(`/api/admin/${slug}/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryFee: Number(deliveryFee || 0),
          discountAmount: Number(discountAmount || 0),
          items: itemsPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: data?.error?.message ?? "No se pudo actualizar." });
      } else {
        setCustomName("");
        setCustomPrice("");
        setFeedback({ type: "ok", msg: "Cambios guardados y totales recalculados." });
        await loadOrderDetail(selectedOrder.id);
        await loadOrders();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmOrder() {
    if (!selectedOrder) return;
    if (!custName.trim()) {
      setFeedback({ type: "err", msg: "Ingresa el nombre del cliente para confirmar la venta." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/${slug}/orders/${selectedOrder.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            ...(existingCustomerId ? { existingCustomerId } : {}),
            name: custName.trim(),
            idType: custIdType,
            idNumber: custIdNumber.trim() || null,
            phone: custPhone.trim() || null,
            address: custAddress.trim() || null,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: data?.error?.message ?? "Error al confirmar." });
      } else {
        setFeedback({
          type: "ok",
          msg: `Pedido ${selectedOrder.orderCode} confirmado y stock descontado.`,
        });
        await loadOrderDetail(selectedOrder.id);
        await loadOrders();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelOrder() {
    if (!selectedOrder) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/${slug}/orders/${selectedOrder.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: data?.error?.message ?? "Error al cancelar." });
      } else {
        setFeedback({ type: "ok", msg: `Pedido ${selectedOrder.orderCode} cancelado.` });
        await loadOrderDetail(selectedOrder.id);
        await loadOrders();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Buzón de Pedidos</h1>
        <p className="text-sm text-slate-600">
          Edita cantidades (ej. 5 → 3) sin dañar inventario, agenda al cliente y genera su
          comprobante PDF.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "PENDING_CONFIRMATION", label: `Pendientes (${counts.PENDING_CONFIRMATION})` },
            { key: "CONFIRMED", label: `Confirmados (${counts.CONFIRMED})` },
            { key: "CANCELLED", label: `Cancelados (${counts.CANCELLED})` },
            { key: "ALL", label: "Todos" },
          ].map((tab) => (
            <Button
              key={tab.key}
              variant={statusFilter === tab.key ? "default" : "outline"}
              size="sm"
              className={statusFilter === tab.key ? "bg-teal-700 hover:bg-teal-800" : ""}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar #código, nombre..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-5">
          {loading ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-slate-500">
                Cargando pedidos...
              </CardContent>
            </Card>
          ) : orders.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-slate-500">
                No hay pedidos en esta bandeja.
              </CardContent>
            </Card>
          ) : (
            orders.map((ord) => (
              <button
                key={ord.id}
                type="button"
                onClick={() => setSelectedId(ord.id)}
                className={`w-full rounded-xl border bg-white p-4 text-left transition ${
                  selectedOrder?.id === ord.id
                    ? "border-teal-700 ring-1 ring-teal-700"
                    : "hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{ord.orderCode}</span>
                  <Badge
                    variant={
                      ord.status === "CONFIRMED"
                        ? "default"
                        : ord.status === "CANCELLED"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {ord.status === "PENDING_CONFIRMATION"
                      ? "Pendiente"
                      : ord.status === "CONFIRMED"
                        ? "Confirmado"
                        : "Cancelado"}
                  </Badge>
                </div>
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className="truncate text-slate-600">
                    {ord.customer?.name || ord.guestName || "Cliente invitado"}
                  </span>
                  <PriceDisplay
                    amount={ord.totalAmount}
                    currency={ord.currency}
                    secondaryCurrency={ord.secondaryCurrency}
                    exchangeRate={ord.exchangeRateSnapshot}
                    className="text-right"
                  />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {!selectedOrder ? (
            <Card>
              <CardContent className="py-16 text-center text-sm text-slate-500">
                Selecciona un ticket del buzón para revisarlo, editarlo o confirmarlo.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-xl">Ticket {selectedOrder.orderCode}</CardTitle>
                    <CardDescription>
                      {selectedOrder.guestName || "Sin nombre"} ·{" "}
                      {selectedOrder.guestPhone || "Sin teléfono"}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {whatsappReplyUrl && (
                      <a href={whatsappReplyUrl} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="text-emerald-700">
                          <MessageCircle className="mr-1.5 h-4 w-4" />
                          WhatsApp
                        </Button>
                      </a>
                    )}
                    {selectedOrder.status === "CONFIRMED" && (
                      <a
                        href={`/api/admin/${slug}/orders/${selectedOrder.id}/pdf`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button size="sm" className="bg-teal-700 hover:bg-teal-800">
                          <FileText className="mr-1.5 h-4 w-4" />
                          Ver Comprobante PDF
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                {selectedOrder.guestNote && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    <strong>Nota del cliente:</strong> {selectedOrder.guestNote}
                  </div>
                )}

                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Productos (Pedido vs. Confirmado)
                  </h3>
                  {editItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium">{item.label}</div>
                        <div className="text-xs text-slate-500">
                          Solicitado inicialmente: <strong>{item.requestedQty}</strong> · P. Unit:{" "}
                          {item.unitPrice}
                        </div>
                      </div>

                      {selectedOrder.status === "PENDING_CONFIRMATION" ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-7 w-7"
                            onClick={() =>
                              setEditItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id
                                    ? { ...x, confirmedQty: Math.max(0, x.confirmedQty - 1) }
                                    : x
                                )
                              )
                            }
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-bold">
                            {item.confirmedQty}
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-7 w-7"
                            onClick={() =>
                              setEditItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id
                                    ? { ...x, confirmedQty: x.confirmedQty + 1 }
                                    : x
                                )
                              )
                            }
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <Badge variant="secondary">Confirmado: {item.confirmedQty}</Badge>
                      )}
                    </div>
                  ))}

                  {selectedOrder.status === "PENDING_CONFIRMATION" && (
                    <div className="grid gap-2 rounded-lg border border-dashed p-3 sm:grid-cols-3">
                      <Input
                        placeholder="Agregar ítem extra..."
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                      />
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Precio unitario"
                        value={customPrice}
                        onChange={(e) => setCustomPrice(e.target.value)}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label className="text-[11px]">Delivery</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={deliveryFee}
                            onChange={(e) => setDeliveryFee(e.target.value)}
                          />
                        </div>
                        <div>
                          <Label className="text-[11px]">Descuento</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={discountAmount}
                            onChange={(e) => setDiscountAmount(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-3">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          onClick={handleSaveEdits}
                        >
                          Guardar edición y recalcular total
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                  <span className="font-semibold">Total del pedido</span>
                  <PriceDisplay
                    amount={selectedOrder.totalAmount}
                    currency={selectedOrder.currency}
                    secondaryCurrency={selectedOrder.secondaryCurrency}
                    exchangeRate={selectedOrder.exchangeRateSnapshot}
                    className="text-right text-lg"
                  />
                </div>

                {selectedOrder.status === "PENDING_CONFIRMATION" && (
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Datos del Cliente para Comprobante y Agenda ({country})
                    </h3>

                    {customers.length > 0 && (
                      <div className="space-y-1.5">
                        <Label className="text-xs">Vincular cliente existente (opcional)</Label>
                        <select
                          className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                          value={existingCustomerId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setExistingCustomerId(id);
                            const found = customers.find((c) => c.id === id);
                            if (found) {
                              setCustName(found.name);
                              if (found.idType) setCustIdType(found.idType);
                              setCustIdNumber(found.idNumber ?? "");
                              setCustPhone(found.phone ?? "");
                              setCustAddress(found.address ?? "");
                            }
                          }}
                        >
                          <option value="">-- Nuevo cliente --</option>
                          {customers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} {c.idNumber ? `(${c.idNumber})` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Nombre completo *</Label>
                        <Input
                          value={custName}
                          onChange={(e) => setCustName(e.target.value)}
                          placeholder="Nombre del cliente"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Tipo ID</Label>
                          <select
                            className="w-full rounded-md border bg-white px-2 py-2 text-sm"
                            value={custIdType}
                            onChange={(e) => setCustIdType(e.target.value as IdType)}
                          >
                            {allowedIdTypes.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-2 space-y-1">
                          <Label className="text-xs">Número ID</Label>
                          <Input
                            value={custIdNumber}
                            onChange={(e) => setCustIdNumber(e.target.value)}
                            placeholder={country === "VE" ? "V-12345678" : "RFC / CURP"}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Teléfono</Label>
                        <Input
                          value={custPhone}
                          onChange={(e) => setCustPhone(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Dirección</Label>
                        <Input
                          value={custAddress}
                          onChange={(e) => setCustAddress(e.target.value)}
                        />
                      </div>
                    </div>

                    {feedback && (
                      <div
                        className={`rounded-lg px-3 py-2 text-sm ${
                          feedback.type === "ok"
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {feedback.msg}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        type="button"
                        disabled={busy}
                        onClick={handleConfirmOrder}
                        className="flex-1 bg-teal-700 hover:bg-teal-800"
                      >
                        {busy ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                        )}
                        Procesar Venta y Descontar Stock
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={busy}
                        onClick={handleCancelOrder}
                      >
                        <XCircle className="mr-1.5 h-4 w-4" />
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}

                {selectedOrder.status !== "PENDING_CONFIRMATION" && feedback && (
                  <div
                    className={`rounded-lg px-3 py-2 text-sm ${
                      feedback.type === "ok"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {feedback.msg}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
