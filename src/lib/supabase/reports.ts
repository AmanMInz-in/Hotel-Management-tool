import { supabase } from "./client";
import { CollectionPeriod } from "@/components/admin/CollectionPeriodFilter";
import { getUdhariRecords } from "./udhari";

export async function getSalesReportDirect(
  period: CollectionPeriod,
  customDate?: string
): Promise<any> {
  let startDate = new Date();
  let endDate = new Date();

  if (period === "custom" && customDate) {
    const [y, m, d] = customDate.split("-").map(Number);
    startDate = new Date(y, m - 1, d, 0, 0, 0, 0);
    endDate = new Date(y, m - 1, d, 23, 59, 59, 999);
  } else if (period === "day") {
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
  } else if (period === "week") {
    const day = startDate.getDay();
    const diff = startDate.getDate() - day + (day === 0 ? -6 : 1);
    startDate.setDate(diff);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
  } else if (period === "month") {
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
  } else {
    startDate = new Date(2000, 0, 1);
  }

  const [billsRes, ordersRes, udhariData, usersRes] = await Promise.all([
    supabase
      .from("Bill")
      .select("*, payments:Payment(*), order:Order(orderNumber), table:RestaurantTable(tableNumber)")
      .gte("createdAt", startDate.toISOString())
      .lte("createdAt", endDate.toISOString())
      .order("createdAt", { ascending: false }),
    supabase
      .from("Order")
      .select("*, table:RestaurantTable(tableNumber), items:OrderItem(*, menuItem:MenuItem(name))")
      .gte("createdAt", startDate.toISOString())
      .lte("createdAt", endDate.toISOString())
      .order("createdAt", { ascending: false }),
    getUdhariRecords(),
    supabase.from("User").select("id, name"),
  ]);

  const bills = billsRes.data || [];
  const orders = ordersRes.data || [];
  const usersMap = new Map<string, string>(
    ((usersRes.data || []) as any[]).map((u) => [u.id, u.name])
  );

  const totalSales = bills.reduce((acc, b) => acc + Number(b.grandTotal || 0), 0);
  const totalBills = bills.length;
  const averageBill = totalBills > 0 ? Math.round(totalSales / totalBills) : 0;

  let cashTotal = 0;
  let upiTotal = 0;
  let cardTotal = 0;

  bills.forEach((b: any) => {
    (b.payments || []).forEach((p: any) => {
      const amt = Number(p.amount || 0);
      if (p.paymentMode === "CASH") cashTotal += amt;
      else if (p.paymentMode === "UPI") upiTotal += amt;
      else if (p.paymentMode === "CARD") cardTotal += amt;
    });
  });

  // Top selling dishes
  const itemCounts: Record<string, { name: string; quantity: number; revenue: number }> = {};
  orders.forEach((o: any) => {
    (o.items || []).forEach((i: any) => {
      if (i.status !== "VOIDED") {
        const name = i.menuItem?.name || "Dish";
        if (!itemCounts[name]) itemCounts[name] = { name, quantity: 0, revenue: 0 };
        itemCounts[name].quantity += i.quantity;
        itemCounts[name].revenue += i.quantity * Number(i.unitPrice);
      }
    });
  });

  const topDishes = Object.values(itemCounts)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  return {
    kpis: {
      totalSales,
      totalBills,
      averageBill,
      totalUdhari: udhariData.totalUdhari,
      activeUdhariCount: udhariData.records.filter((r) => r.remainingBalance > 0).length,
    },
    paymentSplit: {
      cash: cashTotal,
      upi: upiTotal,
      card: cardTotal,
      udhari: udhariData.totalUdhari,
    },
    recentBills: bills.slice(0, 10).map((b: any) => ({
      id: b.id,
      billNumber: b.billNumber,
      orderNumber: b.order?.orderNumber || "ORD-N/A",
      tableNumber: b.table?.tableNumber || "Takeaway",
      grandTotal: Number(b.grandTotal),
      createdAt: b.createdAt,
      paymentMode: b.payments?.[0]?.paymentMode || (b.isUdhari ? "UDHARI" : "CASH"),
    })),
    topDishes,
    recentOrders: orders.map((o: any) => {
      const linkedBill = bills.find((b: any) => b.orderId === o.id);
      const activeItems = (o.items || []).filter((i: any) => i.status !== "VOIDED");
      const itemsSummary = activeItems
        .map((i: any) => `${i.quantity}x ${i.menuItem?.name || "Dish"}`)
        .join(", ");
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        tableNumber: o.table?.tableNumber || "Takeaway",
        waiterName: usersMap.get(o.waiterId) || "Staff",
        customerName: linkedBill?.customerName || o.customerName || null,
        customerPhone: linkedBill?.customerPhone || o.customerPhone || null,
        isUdhari: Boolean(linkedBill?.isUdhari),
        paymentMode:
          linkedBill?.payments?.[0]?.paymentMode ||
          (linkedBill?.isUdhari ? "UDHARI" : o.status === "COMPLETED" ? "CASH" : "-"),
        itemsSummary: itemsSummary || "No items",
        itemCount: activeItems.length,
        grandTotal: Number(linkedBill?.grandTotal || o.grandTotal || o.subtotal || 0),
        status: o.status,
        createdAt: o.createdAt,
      };
    }),
    voidLogs: [],
    udhariRecords: udhariData.records,
    totalUdhari: udhariData.totalUdhari,
  };
}
