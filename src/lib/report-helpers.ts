export function aggregateSalesReport(bills: any[], orders: any[]) {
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
    b.payments?.forEach((p: any) => {
      paymentBreakdown[p.paymentMode] = (paymentBreakdown[p.paymentMode] || 0) + p.amount;
      if (p.paymentMode !== "UDHARI") {
        totalRevenue += p.amount;
      }
    });
  });

  const totalUdhari = udhariBills.reduce((sum, b) => {
    const paid = b.payments?.reduce((s: number, p: any) => s + p.amount, 0) || 0;
    return sum + Math.max(0, b.grandTotal - paid);
  }, 0);

  const totalTaxes = bills.reduce((sum, b) => sum + (b.cgstAmount || 0) + (b.sgstAmount || 0), 0);
  const totalDiscounts = bills.reduce((sum, b) => sum + (b.discountAmount || 0), 0);

  // Top selling dishes
  const dishSalesMap: Record<string, { id: string; name: string; quantity: number; revenue: number }> = {};
  bills.forEach((b) => {
    b.order?.items?.forEach((it: any) => {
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

  return {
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
    udhariBills,
  };
}

export function formatUdhariRecords(udhariBills: any[]) {
  return udhariBills.map((b) => {
    const paidAmount = b.payments?.reduce((s: number, p: any) => s + p.amount, 0) || 0;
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
      payments: b.payments?.map((p: any) => ({
        id: p.id,
        amount: p.amount,
        paymentMode: p.paymentMode,
        createdAt: p.createdAt.toISOString(),
      })) || [],
      createdAt: b.createdAt.toISOString(),
    };
  });
}
