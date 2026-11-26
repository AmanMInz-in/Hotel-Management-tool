import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function getStartDateForPeriod(period: string): Date | null {
  const now = new Date();
  if (period === "day") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  if (period === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  if (period === "month") {
    const start = new Date(now);
    start.setDate(now.getDate() - 30);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const period = req.nextUrl.searchParams.get("period") || "day";
    const startDate = getStartDateForPeriod(period);

    const whereClause: any = {
      paymentStatus: "PAID",
    };
    if (startDate) {
      whereClause.createdAt = { gte: startDate };
    }

    // Execute all 3 report queries in parallel across single round-trip pool
    const [bills, orders, voidLogs] = await Promise.all([
      db.bill.findMany({
        where: startDate ? { createdAt: { gte: startDate } } : undefined,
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
        where: startDate ? { createdAt: { gte: startDate } } : undefined,
        include: {
          table: true,
          waiter: true,
          bills: { include: { payments: true } },
          items: { include: { menuItem: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.voidLog.findMany({
        where: startDate ? { voidedAt: { gte: startDate } } : undefined,
        take: 20,
        orderBy: { voidedAt: "desc" },
        include: {
          authorizedBy: true,
          orderItem: { include: { menuItem: true } },
        },
      }),
    ]);

    const paidBills = bills.filter((b) => b.paymentStatus === "PAID");
    const udhariBills = bills.filter(
      (b) => b.isUdhari || b.paymentStatus === "PENDING_UDHARI" || b.paymentStatus === "PARTIAL_UDHARI"
    );

    const paymentBreakdown: Record<string, number> = {
      CASH: 0,
      UPI: 0,
      CARD: 0,
      UDHARI: 0,
    };

    let totalRevenue = 0;
    bills.forEach((b) => {
      b.payments.forEach((p) => {
        paymentBreakdown[p.paymentMode] =
          (paymentBreakdown[p.paymentMode] || 0) + p.amount;
        if (p.paymentMode !== "UDHARI") {
          totalRevenue += p.amount;
        }
      });
    });

    // Total outstanding Udhari is true unpaid balance
    const totalUdhari = udhariBills.reduce((sum, b) => {
      const paid = b.payments.reduce((s, p) => s + p.amount, 0);
      return sum + Math.max(0, b.grandTotal - paid);
    }, 0);

    const totalTaxes = bills.reduce((sum, b) => sum + b.cgstAmount + b.sgstAmount, 0);
    const totalDiscounts = bills.reduce((sum, b) => sum + b.discountAmount, 0);

    const dishSalesMap: Record<string, { id: string; name: string; quantity: number; revenue: number }> = {};
    bills.forEach((b) => {
      b.order?.items?.forEach((it) => {
        if (it.status !== "VOIDED") {
          const dishId = it.menuItemId;
          if (!dishSalesMap[dishId]) {
            dishSalesMap[dishId] = {
              id: dishId,
              name: it.menuItem.name,
              quantity: 0,
              revenue: 0,
            };
          }
          dishSalesMap[dishId].quantity += it.quantity;
          dishSalesMap[dishId].revenue += it.quantity * it.unitPrice;
        }
      });
    });

    const topSellingDishes = Object.values(dishSalesMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    return NextResponse.json({
      period,
      summary: {
        totalRevenue,
        totalUdhari,
        totalTaxes,
        totalDiscounts,
        ordersCount: orders.length,
        ordersCompleted: orders.filter((o) => o.status === "COMPLETED").length,
        ordersCancelled: orders.filter((o) => o.status === "CANCELLED").length,
        ordersActive: orders.filter((o) => o.status === "ACTIVE").length,
        paymentBreakdown,
      },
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
      udhariRecords: udhariBills.map((b) => {
        const paidAmount = b.payments.reduce((s, p) => s + p.amount, 0);
        const remainingBalance = Math.max(0, b.grandTotal - paidAmount);
        return {
          id: b.id,
          billNumber: b.billNumber,
          orderNumber: b.order?.orderNumber || "ORD",
          tableNumber: b.table?.tableNumber || "Direct",
          customerName: b.customerName || "Customer",
          customerPhone: b.customerPhone || null,
          grandTotal: b.grandTotal,
          paidAmount,
          remainingBalance,
          paymentStatus: b.paymentStatus,
          payments: b.payments.map((p) => ({
            id: p.id,
            amount: p.amount,
            paymentMode: p.paymentMode,
            createdAt: p.createdAt.toISOString(),
          })),
          createdAt: b.createdAt.toISOString(),
        };
      }),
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
