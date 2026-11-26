import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSocketIO } from "@/server/socketServer";
import { SOCKET_ROOMS, SOCKET_EVENTS } from "@/server/events";
import { computeBillTotals } from "@/lib/calculations";
import { DiscountType, PaymentMode } from "@/types";

export async function POST(req: Request) {
  try {
    const {
      orderId,
      discountType,
      discountValue,
      paymentMode,
      cashTendered,
      referenceNumber,
      customerName,
      customerPhone,
      partialPaidAmount,
      partialPaymentMode,
    } = await req.json();

    if (!orderId) {
      return NextResponse.json({ error: "Order ID is required" }, { status: 400 });
    }

    if (paymentMode === "UDHARI" && (!customerName || !customerName.trim())) {
      return NextResponse.json(
        { error: "Customer name is required for Udhari (Credit) settlement" },
        { status: 400 }
      );
    }

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        table: true,
        items: {
          where: { status: { not: "VOIDED" } },
          include: { menuItem: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const calculations = computeBillTotals({
      subtotal: order.subtotal,
      discountType: (discountType as DiscountType) || "NONE",
      discountValue: discountValue || 0,
      taxRatePercent: 5.0,
    });

    const isUdhari = paymentMode === "UDHARI";
    const partialPaid = isUdhari ? (Number(partialPaidAmount) || 0) : 0;
    const partialMode = (partialPaymentMode as PaymentMode) || "CASH";
    const paymentStatus = isUdhari
      ? partialPaid > 0
        ? "PARTIAL_UDHARI"
        : "PENDING_UDHARI"
      : "PAID";

    const billNumber = `INV-${Date.now().toString().slice(-6)}`;
    const cashier =
      (await db.user.findFirst({ where: { role: "ADMIN" } })) ||
      (await db.user.findFirst())!;

    // Initial payments array
    const initialPayments = [];
    if (isUdhari) {
      if (partialPaid > 0) {
        initialPayments.push({
          paymentMode: partialMode,
          amount: partialPaid,
          referenceNumber: `Advance/Partial payment by ${customerName || "Customer"}`,
        });
      }
    } else {
      initialPayments.push({
        paymentMode: (paymentMode as PaymentMode) || "CASH",
        amount: calculations.grandTotal,
        referenceNumber: customerName || referenceNumber || null,
        cashTendered: cashTendered || null,
        changeAmount: cashTendered ? Math.max(0, cashTendered - calculations.grandTotal) : null,
      });
    }

    // Create Bill, Payment, mark Order COMPLETED, reset table to CLEANING
    const [bill] = await db.$transaction([
      db.bill.create({
        data: {
          billNumber,
          orderId: order.id,
          tableId: order.tableId,
          cashierId: cashier.id,
          subtotal: calculations.subtotal,
          discountType: (discountType as DiscountType) || "NONE",
          discountValue: discountValue || 0,
          discountAmount: calculations.discountAmount,
          cgstAmount: calculations.cgstAmount,
          sgstAmount: calculations.sgstAmount,
          roundOff: calculations.roundOff,
          grandTotal: calculations.grandTotal,
          paymentStatus,
          customerName: customerName ? customerName.trim() : null,
          customerPhone: customerPhone ? customerPhone.trim() : null,
          isUdhari,
          payments: initialPayments.length > 0 ? { create: initialPayments } : undefined,
        },
      }),
      db.order.update({
        where: { id: order.id },
        data: {
          status: "COMPLETED",
          customerName: customerName ? customerName.trim() : null,
          customerPhone: customerPhone ? customerPhone.trim() : null,
          grandTotal: calculations.grandTotal,
          taxTotal: calculations.cgstAmount + calculations.sgstAmount,
          discountTotal: calculations.discountAmount,
        },
      }),
      ...(order.tableId
        ? [
            db.restaurantTable.update({
              where: { id: order.tableId },
              data: { status: "CLEANING", activeOrderId: null },
            }),
          ]
        : []),
    ]);

    const io = getSocketIO();
    if (io) {
      io.to(SOCKET_ROOMS.RESTAURANT).emit(SOCKET_EVENTS.BILL_SETTLED, {
        billId: bill.id,
        tableId: order.tableId || "",
        tableNumber: order.table?.tableNumber || "",
        grandTotal: calculations.grandTotal,
        paymentMode: isUdhari && partialPaid > 0 ? partialMode : paymentMode || "CASH",
      });

      if (order.tableId && order.table) {
        io.to(SOCKET_ROOMS.RESTAURANT).emit(SOCKET_EVENTS.TABLE_STATUS_CHANGED, {
          tableId: order.tableId,
          tableNumber: order.table.tableNumber,
          status: "CLEANING",
        });
      }
    }

    const receipt = {
      billNumber: bill.billNumber,
      orderNumber: order.orderNumber,
      tableNumber: order.table?.tableNumber || "Direct",
      customerName: bill.customerName || null,
      customerPhone: bill.customerPhone || null,
      isUdhari: bill.isUdhari,
      paidAmount: isUdhari ? partialPaid : calculations.grandTotal,
      pendingUdhariAmount: isUdhari ? Math.max(0, calculations.grandTotal - partialPaid) : 0,
      paymentMode: isUdhari && partialPaid > 0 ? partialMode : paymentMode,
      items: order.items.map((i) => ({
        name: i.menuItem.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
      subtotal: calculations.subtotal,
      discountAmount: calculations.discountAmount,
      cgstAmount: calculations.cgstAmount,
      sgstAmount: calculations.sgstAmount,
      grandTotal: calculations.grandTotal,
      settledAt: bill.createdAt.toISOString(),
    };

    return NextResponse.json({ success: true, bill, receipt });
  } catch (err) {
    console.error("Bill settlement error:", err);
    return NextResponse.json({ error: "Failed to settle bill" }, { status: 500 });
  }
}
