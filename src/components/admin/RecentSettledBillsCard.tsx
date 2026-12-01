"use client";

import React from "react";
import { Receipt } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface RecentSettledBillsCardProps {
  bills?: Array<{
    billNumber: string;
    tableNumber: string;
    grandTotal: number;
    paymentMode: string;
    createdAt: string;
  }>;
}

export const RecentSettledBillsCard: React.FC<RecentSettledBillsCardProps> = ({ bills }) => {
  return (
    <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900 flex items-center">
          <Receipt className="w-4 h-4 mr-2 text-amber-500" strokeWidth={1.75} />
          Settled Invoices ({bills?.length || 0})
        </h3>
      </div>
      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
        {!bills || bills.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No invoices in this period.</p>
        ) : (
          bills.map((b, idx) => (
            <div key={idx} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-bold text-slate-800 block tabular-nums">#{b.billNumber}</span>
                <span className="text-xs text-slate-500">
                  Table {b.tableNumber} • {new Date(b.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} {new Date(b.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <div className="text-right">
                <span className="font-bold text-emerald-600 block tabular-nums">
                  {formatCurrency(b.grandTotal)}
                </span>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">
                  {b.paymentMode}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
