"use client";

import React, { useState } from "react";
import { BookUser, CheckCircle, Phone, Calendar } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export interface UdhariRecord {
  id: string;
  billNumber: string;
  orderNumber: string;
  tableNumber: string;
  customerName: string;
  customerPhone?: string | null;
  grandTotal: number;
  paidAmount?: number;
  remainingBalance?: number;
  paymentStatus: string;
  createdAt: string;
}

interface UdhariLedgerCardProps {
  records: UdhariRecord[];
  totalUdhari: number;
  onRefresh: () => void;
}

export const UdhariLedgerCard: React.FC<UdhariLedgerCardProps> = ({ records, totalUdhari, onRefresh }) => {
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [selectedMode, setSelectedMode] = useState<string>("CASH");
  const [loading, setLoading] = useState(false);

  const pendingRecords = records.filter(
    (r) => r.paymentStatus === "PENDING_UDHARI" || r.paymentStatus === "PARTIAL_UDHARI"
  );

  const startSettling = (record: UdhariRecord) => {
    const bal = record.remainingBalance !== undefined ? record.remainingBalance : record.grandTotal;
    setSettlingId(record.id);
    setPaymentAmount(bal.toString());
    setSelectedMode("CASH");
  };

  const handleSettle = async (billId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/udhari/settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          billId,
          paymentMode: selectedMode,
          paymentAmount: parseFloat(paymentAmount) || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to process payment");
      setSettlingId(null);
      onRefresh();
    } catch (e: any) {
      alert(e.message || "Error clearing Udhari");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
            <BookUser className="w-4 h-4" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">Customer Udhari Ledger (Credit)</h2>
            <p className="text-xs text-slate-500">
              Admin Only • {pendingRecords.length} accounts with pending balance
            </p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 flex items-center space-x-2 self-start sm:self-auto">
          <span className="text-[11px] font-bold text-amber-800 uppercase">Total Outstanding:</span>
          <span className="text-sm font-black font-mono text-amber-950 tabular-nums">
            {formatCurrency(totalUdhari)}
          </span>
        </div>
      </div>

      {pendingRecords.length === 0 ? (
        <div className="py-8 text-center text-slate-400 text-xs font-medium">
          Zero pending Udhari bills! All customer credits are settled.
        </div>
      ) : (
        <div className="space-y-2.5">
          {pendingRecords.map((r) => {
            const paid = r.paidAmount || 0;
            const balance = r.remainingBalance !== undefined ? r.remainingBalance : r.grandTotal;
            const isPartial = r.paymentStatus === "PARTIAL_UDHARI" || paid > 0;

            return (
              <div
                key={r.id}
                className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-100/70 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-black text-slate-900">{r.customerName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isPartial
                          ? "bg-blue-50 text-blue-800 border-blue-200"
                          : "bg-amber-100 text-amber-800 border-amber-300"
                      }`}
                    >
                      {isPartial ? "Partially Paid" : "Full Credit"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    {r.customerPhone && (
                      <span className="flex items-center space-x-1 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{r.customerPhone}</span>
                      </span>
                    )}
                    <span>Table {r.tableNumber}</span>
                    <span className="font-mono">{r.billNumber}</span>
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 self-end sm:self-auto">
                  <div className="text-right">
                    <div className="text-xs text-slate-500">
                      Bill: <span className="font-mono">{formatCurrency(r.grandTotal)}</span>
                      {paid > 0 && <span> • Paid: <span className="font-mono text-emerald-700">{formatCurrency(paid)}</span></span>}
                    </div>
                    <div className="text-base font-black font-mono text-amber-900 tabular-nums">
                      Due: {formatCurrency(balance)}
                    </div>
                  </div>

                  {settlingId === r.id ? (
                    <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-xl border border-slate-300 shadow-sm animate-in fade-in">
                      <input
                        type="number"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        placeholder="Amount"
                        max={balance}
                        className="w-20 text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-bold font-mono text-slate-900"
                      />
                      <select
                        value={selectedMode}
                        onChange={(e) => setSelectedMode(e.target.value)}
                        className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-bold text-slate-700"
                      >
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="CARD">Card</option>
                      </select>
                      <button
                        onClick={() => handleSettle(r.id)}
                        disabled={loading}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors"
                      >
                        {loading ? "..." : "Collect"}
                      </button>
                      <button
                        onClick={() => setSettlingId(null)}
                        className="px-1.5 py-1 text-xs text-slate-400 hover:text-slate-800"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => startSettling(r)}
                      className="px-3 py-1.5 bg-white border border-slate-200 hover:border-emerald-500 text-emerald-700 hover:bg-emerald-50 font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1 transition-all"
                    >
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Collect Payment</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
