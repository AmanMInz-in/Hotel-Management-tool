"use client";

import React from "react";
import { formatCurrency } from "@/lib/utils";
import { BillComputationOutput } from "@/lib/calculations";
import { DiscountType } from "@/types";

interface BillBreakdownSummaryProps {
  totals: BillComputationOutput;
  discountType: DiscountType;
  discountValue: number;
}

export const BillBreakdownSummary: React.FC<BillBreakdownSummaryProps> = ({
  totals,
  discountType,
  discountValue,
}) => {
  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-sm">
      <div className="flex justify-between text-slate-600">
        <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Item Subtotal</span>
        <span className="font-mono tabular-nums text-slate-800">{formatCurrency(totals.subtotal)}</span>
      </div>

      {totals.discountAmount > 0 ? (
        <div className="flex justify-between text-emerald-600 font-medium">
          <span className="text-xs uppercase tracking-wider">Discount ({discountType === "PERCENTAGE" ? `${discountValue}%` : "Flat"})</span>
          <span className="font-mono tabular-nums">-{formatCurrency(totals.discountAmount)}</span>
        </div>
      ) : null}

      <div className="flex justify-between text-slate-500 text-xs">
        <span>CGST (2.5%)</span>
        <span className="font-mono tabular-nums text-slate-700">{formatCurrency(totals.cgstAmount)}</span>
      </div>
      <div className="flex justify-between text-slate-500 text-xs">
        <span>SGST (2.5%)</span>
        <span className="font-mono tabular-nums text-slate-700">{formatCurrency(totals.sgstAmount)}</span>
      </div>

      {totals.roundOff !== 0 ? (
        <div className="flex justify-between text-slate-500 text-xs">
          <span>Round-off</span>
          <span className="font-mono tabular-nums text-slate-600">{formatCurrency(totals.roundOff)}</span>
        </div>
      ) : null}

      <div className="flex justify-between items-center text-base font-bold text-slate-900 pt-3 border-t border-slate-200">
        <span className="uppercase tracking-wide text-xs text-slate-600">Grand Total</span>
        <span className="text-xl font-mono tabular-nums text-amber-600 font-black">
          {formatCurrency(totals.grandTotal)}
        </span>
      </div>
    </div>
  );
};
