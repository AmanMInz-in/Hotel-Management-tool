import { supabase } from "./client";
import { DiscountType, PaymentMode } from "@/types";
import { getCurrentUser } from "./auth";

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).substring(2, 9);
  return `c${ts}${rnd}`;
}

export async function settleBillDirect(data: {
  orderId: string;
  discountType: DiscountType;
  discountValue: number;
  paymentMode: PaymentMode;
  cashTendered?: number;
  customerName?: string;
  customerPhone?: string;
  partialPaidAmount?: number;
  partialPaymentMode?: "CASH" | "UPI" | "CARD";
}): Promise<any> {
  const user = getCurrentUser();
  const cashierId = user?.id || "cmx3t5e2800008apg3tpdnw6a";

  // 1. Get Order with Items
  const { data: order, error: oErr } = await supabase
    .from("Order")
    .select(`
      *,
      table:RestaurantTable(*),
      items:OrderItem(*, menuItem:MenuItem(*))
    `)
    .eq("id", data.orderId)
    .single();

  if (oErr || !order) throw new Error("Order not found");

  const validItems = (order.items || []).filter((i: any) => i.status !== "VOIDED");
  const subtotal = validItems.reduce((acc: number, it: any) => acc + it.quantity * it.unitPrice, 0);

  let discountAmount = 0;
  if (data.discountType === "PERCENTAGE") {
    discountAmount = Math.round((subtotal * data.discountValue) / 100 * 100) / 100;
  } else if (data.discountType === "FLAT") {
    discountAmount = Math.min(data.discountValue, subtotal);
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const cgstAmount = Math.round(taxableAmount * 0.025 * 100) / 100;
  const sgstAmount = Math.round(taxableAmount * 0.025 * 100) / 100;
  const grandTotal = Math.round(taxableAmount + cgstAmount + sgstAmount);

  const isUdhari = data.paymentMode === "UDHARI";
  const partialPaidAmount = data.partialPaidAmount || 0;
  const pendingUdhariAmount = isUdhari ? Math.max(0, grandTotal - partialPaidAmount) : 0;
  const paymentStatus = isUdhari && pendingUdhariAmount > 0 ? "PENDING_UDHARI" : "PAID";

  const billId = generateCuid();
  const billNumber = `INV-${Date.now().toString().slice(-6)}`;

  // 2. Insert Bill
  const { error: bErr } = await supabase.from("Bill").insert({
    id: billId,
    billNumber,
    orderId: order.id,
    tableId: order.tableId,
    cashierId,
    customerName: data.customerName || order.customerName || null,
    customerPhone: data.customerPhone || order.customerPhone || null,
    isUdhari,
    subtotal,
    discountType: data.discountType,
    discountValue: data.discountValue,
    discountAmount,
    cgstAmount,
    sgstAmount,
    grandTotal,
    paymentStatus,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (bErr) throw new Error(bErr.message || "Failed to create bill");

  // 3. Insert Payment
  const paymentMode = isUdhari && partialPaidAmount > 0 ? (data.partialPaymentMode || "CASH") : data.paymentMode;
  const paymentAmount = isUdhari ? partialPaidAmount : grandTotal;

  if (paymentAmount > 0) {
    await supabase.from("Payment").insert({
      id: generateCuid(),
      billId,
      paymentMode,
      amount: paymentAmount,
      cashTendered: data.cashTendered || null,
      createdAt: new Date().toISOString(),
    });
  }

  // 4. Update Order to Completed & Release Table
  await supabase
    .from("Order")
    .update({ status: "COMPLETED", updatedAt: new Date().toISOString() })
    .eq("id", order.id);

  if (order.tableId) {
    await supabase
      .from("RestaurantTable")
      .update({ status: "AVAILABLE", activeOrderId: null, updatedAt: new Date().toISOString() })
      .eq("id", order.tableId);
  }

  // 5. Build Receipt
  const receipt = {
    billNumber,
    tableNumber: order.table?.tableNumber || "Takeaway",
    orderNumber: order.orderNumber,
    items: validItems.map((i: any) => ({
      name: i.menuItem?.name || "Item",
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    })),
    subtotal,
    discountAmount,
    cgstAmount,
    sgstAmount,
    grandTotal,
    paymentMode: data.paymentMode,
    settledAt: new Date().toISOString(),
    customerName: data.customerName || null,
    customerPhone: data.customerPhone || null,
    isUdhari,
    paidAmount: partialPaidAmount,
    pendingUdhariAmount,
  };

  return receipt;
}
