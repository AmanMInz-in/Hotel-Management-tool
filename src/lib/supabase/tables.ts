import { supabase } from "./client";
import { RestaurantTableDTO, SectionDTO } from "@/types";

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).substring(2, 9);
  return `c${ts}${rnd}`;
}

export async function getTablesWithSections(): Promise<{
  sections: SectionDTO[];
  tables: RestaurantTableDTO[];
}> {
  const [secRes, tabRes, ordRes] = await Promise.all([
    supabase.from("Section").select("*").order("sortOrder", { ascending: true }),
    supabase.from("RestaurantTable").select("*, section:Section(*)").order("tableNumber", { ascending: true }),
    supabase.from("Order").select("*, items:OrderItem(*, menuItem:MenuItem(*))").eq("status", "ACTIVE"),
  ]);

  if (secRes.error) throw new Error(secRes.error.message);
  if (tabRes.error) throw new Error(tabRes.error.message);

  const sections: SectionDTO[] = (secRes.data || []).map((s: any) => ({
    id: s.id,
    name: s.name,
    sortOrder: s.sortOrder,
  }));

  const activeOrders = ordRes.data || [];

  const tables: RestaurantTableDTO[] = (tabRes.data || []).map((t: any) => {
    const rawOrder = activeOrders.find((o: any) => o.tableId === t.id);
    let activeOrder = null;

    if (rawOrder) {
      activeOrder = {
        id: rawOrder.id,
        orderNumber: rawOrder.orderNumber,
        tableId: rawOrder.tableId,
        waiterId: rawOrder.waiterId,
        status: rawOrder.status,
        orderType: rawOrder.orderType,
        customerName: rawOrder.customerName,
        customerPhone: rawOrder.customerPhone,
        subtotal: Number(rawOrder.subtotal || 0),
        taxTotal: Number(rawOrder.taxTotal || 0),
        discountTotal: Number(rawOrder.discountTotal || 0),
        grandTotal: Number(rawOrder.grandTotal || 0),
        notes: rawOrder.notes,
        createdAt: rawOrder.createdAt,
        items: (rawOrder.items || []).map((i: any) => ({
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
      };
    }

    return {
      id: t.id,
      tableNumber: t.tableNumber,
      sectionId: t.sectionId,
      sectionName: t.section?.name,
      capacity: t.capacity,
      status: t.status,
      activeOrderId: t.activeOrderId || (activeOrder ? activeOrder.id : null),
      mergedIntoTableId: t.mergedIntoTableId,
      posX: t.posX || 0,
      posY: t.posY || 0,
      activeOrder,
    };
  });

  return { sections, tables };
}

export async function createRestaurantTable(data: {
  tableNumber: string;
  sectionId: string;
  capacity: number;
}): Promise<void> {
  const { error } = await supabase.from("RestaurantTable").insert({
    id: generateCuid(),
    tableNumber: data.tableNumber.trim().toUpperCase(),
    sectionId: data.sectionId,
    capacity: data.capacity,
    status: "AVAILABLE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);
}

export async function updateRestaurantTable(
  tableId: string,
  data: { tableNumber: string; sectionId: string; capacity: number }
): Promise<void> {
  const { error } = await supabase
    .from("RestaurantTable")
    .update({
      tableNumber: data.tableNumber.trim().toUpperCase(),
      sectionId: data.sectionId,
      capacity: data.capacity,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", tableId);

  if (error) throw new Error(error.message);
}

export async function deleteRestaurantTable(tableId: string): Promise<void> {
  const { error } = await supabase.from("RestaurantTable").delete().eq("id", tableId);
  if (error) throw new Error(error.message);
}

export async function setTableStatus(
  tableId: string,
  status: "AVAILABLE" | "OCCUPIED" | "BILL_REQUESTED" | "CLEANING"
): Promise<void> {
  const { error } = await supabase
    .from("RestaurantTable")
    .update({ status, updatedAt: new Date().toISOString() })
    .eq("id", tableId);

  if (error) throw new Error(error.message);
}

export async function transferTable(
  fromTableId: string,
  toTableId: string
): Promise<void> {
  const { data: order } = await supabase
    .from("Order")
    .select("id")
    .eq("tableId", fromTableId)
    .eq("status", "ACTIVE")
    .single();

  if (!order) throw new Error("Source table has no active order");

  await supabase
    .from("Order")
    .update({ tableId: toTableId, updatedAt: new Date().toISOString() })
    .eq("id", order.id);

  await supabase
    .from("RestaurantTable")
    .update({ status: "OCCUPIED", activeOrderId: order.id, updatedAt: new Date().toISOString() })
    .eq("id", toTableId);

  await supabase
    .from("RestaurantTable")
    .update({ status: "AVAILABLE", activeOrderId: null, updatedAt: new Date().toISOString() })
    .eq("id", fromTableId);
}
