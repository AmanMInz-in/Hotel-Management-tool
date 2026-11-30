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
  const [secRes, tabRes] = await Promise.all([
    supabase.from("Section").select("*").order("sortOrder", { ascending: true }),
    supabase
      .from("RestaurantTable")
      .select(`
        *,
        section:Section(*),
        activeOrder:Order!RestaurantTable_activeOrderId_fkey(
          *,
          items:OrderItem(
            *,
            menuItem:MenuItem(*)
          )
        )
      `)
      .order("tableNumber", { ascending: true }),
  ]);

  if (secRes.error) throw new Error(secRes.error.message);
  if (tabRes.error) throw new Error(tabRes.error.message);

  const sections: SectionDTO[] = (secRes.data || []).map((s: any) => ({
    id: s.id,
    name: s.name,
    sortOrder: s.sortOrder,
  }));

  const tables: RestaurantTableDTO[] = (tabRes.data || []).map((t: any) => {
    let activeOrder = null;
    if (t.activeOrder) {
      activeOrder = {
        id: t.activeOrder.id,
        orderNumber: t.activeOrder.orderNumber,
        tableId: t.activeOrder.tableId,
        waiterId: t.activeOrder.waiterId,
        status: t.activeOrder.status,
        orderType: t.activeOrder.orderType,
        customerName: t.activeOrder.customerName,
        customerPhone: t.activeOrder.customerPhone,
        subtotal: Number(t.activeOrder.subtotal || 0),
        taxTotal: Number(t.activeOrder.taxTotal || 0),
        discountTotal: Number(t.activeOrder.discountTotal || 0),
        grandTotal: Number(t.activeOrder.grandTotal || 0),
        notes: t.activeOrder.notes,
        createdAt: t.activeOrder.createdAt,
        items: (t.activeOrder.items || []).map((i: any) => ({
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
      activeOrderId: t.activeOrderId,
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
  const { data: source, error: sErr } = await supabase
    .from("RestaurantTable")
    .select("activeOrderId")
    .eq("id", fromTableId)
    .single();

  if (sErr || !source?.activeOrderId) throw new Error("Source table has no active order");

  await supabase
    .from("Order")
    .update({ tableId: toTableId, updatedAt: new Date().toISOString() })
    .eq("id", source.activeOrderId);

  await supabase
    .from("RestaurantTable")
    .update({ status: "OCCUPIED", activeOrderId: source.activeOrderId, updatedAt: new Date().toISOString() })
    .eq("id", toTableId);

  await supabase
    .from("RestaurantTable")
    .update({ status: "AVAILABLE", activeOrderId: null, updatedAt: new Date().toISOString() })
    .eq("id", fromTableId);
}
