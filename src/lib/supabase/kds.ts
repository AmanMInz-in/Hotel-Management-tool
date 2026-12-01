import { supabase } from "./client";
import { OrderDTO, ItemStatus } from "@/types";

export async function getKDSTickets(): Promise<OrderDTO[]> {
  const { data, error } = await supabase
    .from("Order")
    .select(`
      *,
      table:RestaurantTable(tableNumber),
      items:OrderItem(
        *,
        menuItem:MenuItem(name)
      )
    `)
    .eq("status", "ACTIVE")
    .order("createdAt", { ascending: true });

  if (error) throw new Error(error.message);

  return (data || [])
    .filter((o: any) =>
      (o.items || []).some((i: any) =>
        ["PENDING", "PREPARING", "READY_TO_SERVE"].includes(i.status)
      )
    )
    .map((o: any) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      tableId: o.tableId,
      tableNumber: o.table?.tableNumber || "Takeaway",
      waiterId: o.waiterId,
      status: o.status,
      orderType: o.orderType,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      subtotal: Number(o.subtotal || 0),
      taxTotal: Number(o.taxTotal || 0),
      discountTotal: Number(o.discountTotal || 0),
      grandTotal: Number(o.grandTotal || 0),
      notes: o.notes,
      createdAt: o.createdAt,
      items: (o.items || []).map((i: any) => ({
        id: i.id,
        orderId: i.orderId,
        menuItemId: i.menuItemId,
        menuItemName: i.menuItem?.name || "Item",
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
        roundNumber: i.roundNumber,
        isAddon: Boolean(i.isAddon),
        status: i.status,
        notes: i.notes,
      })),
    }));
}

export async function updateItemStatus(
  itemId: string,
  newStatus: ItemStatus
): Promise<void> {
  const { error } = await supabase
    .from("OrderItem")
    .update({ status: newStatus, updatedAt: new Date().toISOString() })
    .eq("id", itemId);

  if (error) throw new Error(error.message);
}

export async function bumpKDSTicket(orderId: string): Promise<void> {
  const { error } = await supabase
    .from("OrderItem")
    .update({ status: "SERVED", updatedAt: new Date().toISOString() })
    .eq("orderId", orderId)
    .neq("status", "VOIDED");

  if (error) throw new Error(error.message);
}

export async function voidOrderItem(
  itemId: string,
  pin: string,
  reason: string
): Promise<void> {
  if (pin !== "1234") {
    throw new Error("Invalid Manager Void PIN");
  }

  const { error } = await supabase
    .from("OrderItem")
    .update({
      status: "VOIDED",
      voidReason: reason,
      voidedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    .eq("id", itemId);

  if (error) throw new Error(error.message);
}
