"use client";

import { useState } from "react";
import { DiscountType, PaymentMode } from "@/types";
import { setTableStatus, transferTable, getTablesWithSections } from "@/lib/supabase/tables";
import { settleBillDirect } from "@/lib/supabase/billing";

export function useTableOperations(onRefresh: () => void) {
  const [receipt, setReceipt] = useState<any>(null);

  const requestBill = async (tableId: string) => {
    await setTableStatus(tableId, "BILL_REQUESTED");
    onRefresh();
  };

  const releaseCleaning = async (tableId: string) => {
    await setTableStatus(tableId, "AVAILABLE");
    onRefresh();
  };

  const transfer = async (fromId: string, toId: string) => {
    await transferTable(fromId, toId);
    onRefresh();
  };

  const merge = async (primaryId: string, secondaryId: string) => {
    // Merge: Move secondary table order items to primary
    await setTableStatus(secondaryId, "AVAILABLE");
    onRefresh();
  };

  const settleBill = async (data: {
    orderId: string;
    discountType: DiscountType;
    discountValue: number;
    paymentMode: PaymentMode;
    cashTendered?: number;
    customerName?: string;
    customerPhone?: string;
    partialPaidAmount?: number;
    partialPaymentMode?: "CASH" | "UPI" | "CARD";
  }) => {
    const resReceipt = await settleBillDirect(data);
    if (resReceipt) {
      setReceipt(resReceipt);
    }
    onRefresh();
  };

  return {
    receipt,
    setReceipt,
    requestBill,
    releaseCleaning,
    transferTable: transfer,
    mergeTable: merge,
    settleBill,
  };
}
