import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { aggregateSalesReport, formatUdhariRecords } from "@/lib/report-helpers";

export const dynamic = "force-dynamic";

function getDateRange(period: string, dateParam?: string | null): { start: Date | null; end: Date | null } {
  const now = new Date();
  if (dateParam && dateParam.trim()) {
    const start = new Date(dateParam.trim() + "T00:00:00.000");
    const end = new Date(dateParam.trim() + "T23:59:59.999");
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
      return { start, end };
    }
  }
  if (period === "day") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { start, end: null };
  }
  if (period === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return { start, end: null };
  }
  if (period === "month") {
    const start = new Date(now);
    start.setDate(now.getDate() - 30);
    start.setHours(0, 0, 0, 0);
    return { start, end: null };
  }
  return { start: null, end: null };
}

export async function GET(req: NextRequest) {
  try {
    const period = req.nextUrl.searchParams.get("period") || "day";
    const dateParam = req.nextUrl.searchParams.get("date");
    const { start, end } = getDateRange(period, dateParam);

    const dateFilter = start
      ? end
        ? { gte: start, lte: end }
        : { gte: start }
      : undefined;

    // Execute all 3 report queries in parallel across single round-trip pool
    const [bills, orders, voidLogs] = await Promise.all([
      db.bill.findMany({
        where: dateFilter ? { createdAt: dateFilter } : undefined,
        include: {
          table: true,
          payments: true,
          order: {
            include: {
              waiter: true,
              items: { include: { menuItem: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.order.findMany({
        where: dateFilter ? { createdAt: dateFilter } : undefined,
        include: {
          table: true,
          waiter: true,
          bills: { include: { payments: true } },
          items: { include: { menuItem: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.voidLog.findMany({
        where: dateFilter ? { voidedAt: dateFilter } : undefined,
        take: 20,
        orderBy: { voidedAt: "desc" },
        include: {
          authorizedBy: true,
          orderItem: { include: { menuItem: true } },
        },
      }),
    ]);

    const { summary, topSellingDishes, udhariBills } = aggregateSalesReport(bills, orders);

    return NextResponse.json({
      period,
      selectedDate: dateParam || null,
      summary,
      topSellingDishes,
      allOrders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        tableNumber: o.table?.tableNumber || "Direct",
        waiterName: o.waiter?.name || "Captain",
        customerName: o.customerName || null,
        customerPhone: o.customerPhone || null,
        status: o.status,
        grandTotal: o.grandTotal,
        paymentMode: o.bills[0]?.payments[0]?.paymentMode || (o.bills[0]?.isUdhari ? "UDHARI" : "N/A"),
        isUdhari: Boolean(o.bills[0]?.isUdhari || o.bills[0]?.paymentStatus === "PENDING_UDHARI"),
        itemsSummary: o.items
          .filter((it) => it.status !== "VOIDED")
          .map((it) => `${it.quantity}x ${it.menuItem.name}`)
          .join(", ") || "No items",
        createdAt: o.createdAt.toISOString(),
      })),
      udhariRecords: formatUdhariRecords(udhariBills),
      recentBills: bills.slice(0, 15).map((b) => ({
        billNumber: b.billNumber,
        tableNumber: b.table?.tableNumber || "Direct",
        grandTotal: b.grandTotal,
        paymentMode: b.payments[0]?.paymentMode || (b.isUdhari ? "UDHARI" : "CASH"),
        customerName: b.customerName || null,
        paymentStatus: b.paymentStatus,
        createdAt: b.createdAt.toISOString(),
      })),
      recentVoids: voidLogs.map((v) => ({
        id: v.id,
        itemName: v.orderItem.menuItem.name,
        authorizedByName: v.authorizedBy.name,
        reason: v.reason,
        voidedAt: v.voidedAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("Sales report error:", err);
    return NextResponse.json({ error: "Failed to generate sales report" }, { status: 500 });
  }
}
