import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { billId, paymentMode = "CASH", paymentAmount } = await req.json();

    if (!billId) {
      return NextResponse.json({ error: "Bill ID is required" }, { status: 400 });
    }

    const bill = await db.bill.findUnique({
      where: { id: billId },
      include: { payments: true },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 });
    }

    if (bill.paymentStatus === "PAID") {
      return NextResponse.json({ error: "Bill is already fully settled" }, { status: 400 });
    }

    const totalPaidSoFar = bill.payments.reduce((sum, p) => sum + p.amount, 0);
    const outstanding = Math.max(0, bill.grandTotal - totalPaidSoFar);

    // If custom paymentAmount provided, use it (capped at outstanding); otherwise settle full outstanding
    const amountToPay = paymentAmount !== undefined && paymentAmount !== null && Number(paymentAmount) > 0
      ? Math.min(Number(paymentAmount), outstanding)
      : outstanding;

    if (amountToPay <= 0) {
      return NextResponse.json({ error: "Invalid payment amount" }, { status: 400 });
    }

    const newTotalPaid = totalPaidSoFar + amountToPay;
    const isFullyPaid = newTotalPaid >= bill.grandTotal - 0.05;

    const updated = await db.$transaction([
      db.bill.update({
        where: { id: billId },
        data: {
          paymentStatus: isFullyPaid ? "PAID" : "PARTIAL_UDHARI",
          isUdhari: !isFullyPaid,
        },
      }),
      db.payment.create({
        data: {
          billId: bill.id,
          paymentMode,
          amount: amountToPay,
          referenceNumber: `${isFullyPaid ? "Full" : "Partial"} Udhari payment by ${bill.customerName || "Customer"}`,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      bill: updated[0],
      amountPaid: amountToPay,
      remainingBalance: Math.max(0, bill.grandTotal - newTotalPaid),
      isFullyPaid,
    });
  } catch (err) {
    console.error("Udhari settlement error:", err);
    return NextResponse.json({ error: "Failed to settle Udhari" }, { status: 500 });
  }
}
