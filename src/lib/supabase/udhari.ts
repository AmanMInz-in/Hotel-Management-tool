import { supabase } from "./client";

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).substring(2, 9);
  return `c${ts}${rnd}`;
}

export async function getUdhariRecords(): Promise<{
  records: any[];
  totalUdhari: number;
}> {
  const { data, error } = await supabase
    .from("Bill")
    .select(`
      *,
      order:Order(orderNumber),
      table:RestaurantTable(tableNumber),
      payments:Payment(*)
    `)
    .eq("isUdhari", true)
    .order("createdAt", { ascending: false });

  if (error) throw new Error(error.message);

  let totalUdhari = 0;

  const records = (data || []).map((b: any) => {
    const totalPaid = (b.payments || []).reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);
    const remainingBalance = Math.max(0, Number(b.grandTotal) - totalPaid);
    totalUdhari += remainingBalance;

    return {
      id: b.id,
      billNumber: b.billNumber,
      orderNumber: b.order?.orderNumber || "ORD-N/A",
      tableNumber: b.table?.tableNumber || "Takeaway",
      customerName: b.customerName || "Walk-in Customer",
      customerPhone: b.customerPhone,
      grandTotal: Number(b.grandTotal),
      paidAmount: totalPaid,
      remainingBalance,
      paymentStatus: b.paymentStatus,
      createdAt: b.createdAt,
    };
  });

  return { records, totalUdhari };
}

export async function settleUdhariPayment(
  billId: string,
  paymentMode: string,
  paymentAmount?: number
): Promise<void> {
  const { data: bill, error: bErr } = await supabase
    .from("Bill")
    .select("*, payments:Payment(*)")
    .eq("id", billId)
    .single();

  if (bErr || !bill) throw new Error("Bill not found");

  const totalPaid = (bill.payments || []).reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);
  const currentBalance = Math.max(0, Number(bill.grandTotal) - totalPaid);
  const amountToPay = paymentAmount !== undefined ? Math.min(paymentAmount, currentBalance) : currentBalance;

  if (amountToPay > 0) {
    await supabase.from("Payment").insert({
      id: generateCuid(),
      billId,
      paymentMode,
      amount: amountToPay,
      createdAt: new Date().toISOString(),
    });
  }

  const newBalance = currentBalance - amountToPay;
  const newStatus = newBalance <= 0 ? "PAID" : "PENDING_UDHARI";

  await supabase
    .from("Bill")
    .update({ paymentStatus: newStatus, updatedAt: new Date().toISOString() })
    .eq("id", billId);
}
