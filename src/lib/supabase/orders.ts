import { supabase } from "./client";
import { OrderDTO } from "@/types";
import { CartItem } from "@/hooks/useOrderCart";
import { getCurrentUser } from "./auth";

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).substring(2, 9);
  return `c${ts}${rnd}`;
}

export async function createOrder(
  tableId: string,
  items: CartItem[],
  notes?: string
): Promise<string> {
  const user = getCurrentUser();
  const waiterId = user?.id || "cmx3t5e2800008apg3tpdnw6a"; // Fallback to primary admin

  const subtotal = items.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
  const taxTotal = Math.round(subtotal * 0.05 * 100) / 100;
  const grandTotal = subtotal + taxTotal;
  const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
  const orderId = generateCuid();

  // 1. Insert Order
  const { error: oErr } = await supabase.from("Order").insert({
    id: orderId,
    orderNumber,
    tableId,
    waiterId,
    status: "ACTIVE",
    orderType: "DINE_IN",
    subtotal,
    taxTotal,
    discountTotal: 0,
    grandTotal,
    notes: notes || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (oErr) throw new Error(oErr.message || "Failed to create order");

  // 2. Insert Order Items
  const orderItemsPayload = items.map((it) => ({
    id: generateCuid(),
    orderId,
    menuItemId: it.menuItemId,
    quantity: it.quantity,
    unitPrice: it.unitPrice,
    notes: it.notes || null,
    roundNumber: 1,
    isAddon: false,
    status: "PENDING",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  const { error: iErr } = await supabase.from("OrderItem").insert(orderItemsPayload);
  if (iErr) throw new Error(iErr.message || "Failed to insert order items");

  // 3. Mark Table as Occupied
  await supabase
    .from("RestaurantTable")
    .update({
      status: "OCCUPIED",
      activeOrderId: orderId,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", tableId);

  return orderId;
}

export async function addOrderAddons(
  orderId: string,
  items: CartItem[]
): Promise<void> {
  const { data: existingItems } = await supabase
    .from("OrderItem")
    .select("roundNumber")
    .eq("orderId", orderId);

  const maxRound = (existingItems || []).reduce((max, i) => Math.max(max, i.roundNumber || 1), 1);
  const nextRound = maxRound + 1;

  const addonsPayload = items.map((it) => ({
    id: generateCuid(),
    orderId,
    menuItemId: it.menuItemId,
    quantity: it.quantity,
    unitPrice: it.unitPrice,
    notes: it.notes || null,
    roundNumber: nextRound,
    isAddon: true,
    status: "PENDING",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  const { error: aErr } = await supabase.from("OrderItem").insert(addonsPayload);
  if (aErr) throw new Error(aErr.message || "Failed to add items to order");

  // Re-calculate subtotal
  const { data: allItems } = await supabase
    .from("OrderItem")
    .select("quantity, unitPrice")
    .eq("orderId", orderId)
    .neq("status", "VOIDED");

  const subtotal = (allItems || []).reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
  const taxTotal = Math.round(subtotal * 0.05 * 100) / 100;

  await supabase
    .from("Order")
    .update({
      subtotal,
      taxTotal,
      grandTotal: subtotal + taxTotal,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", orderId);
}

export async function cancelOrder(orderId: string, reason: string): Promise<void> {
  const { data: order } = await supabase.from("Order").select("tableId").eq("id", orderId).single();

  await supabase
    .from("Order")
    .update({ status: "CANCELLED", notes: reason, updatedAt: new Date().toISOString() })
    .eq("id", orderId);

  if (order?.tableId) {
    await supabase
      .from("RestaurantTable")
      .update({ status: "AVAILABLE", activeOrderId: null, updatedAt: new Date().toISOString() })
      .eq("id", order.tableId);
  }
}
