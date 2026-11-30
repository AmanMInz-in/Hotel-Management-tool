"use client";

import React, { useState } from "react";
import { BookUser, CheckCircle, Phone, Calendar } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { settleUdhariPayment } from "@/lib/supabase/udhari";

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
      await settleUdhariPayment(billId, selectedMode, parseFloat(paymentAmount) || undefined);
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
            <p className="text-xs text-slate-500">Admin Only • {pendingRecords.length} accounts with pending balance</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-500 font-medium">Total Credit Out:</span>
          <span className="text-sm font-black font-mono text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-xl">
            {formatCurrency(totalUdhari)}
          </span>
        </div>
      </div>

      {pendingRecords.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-2">
          <p className="text-sm font-bold text-slate-700">No Pending Udhari</p>
          <p className="text-xs text-slate-500">All customer tabs and credit bills are settled.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {pendingRecords.map((r) => {
            const remaining = r.remainingBalance !== undefined ? r.remainingBalance : r.grandTotal;
            const paid = r.paidAmount || 0;
            const isSettlingThis = settlingId === r.id;

            return (
              <div key={r.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{r.customerName}</h3>
                    {r.customerPhone && (
                      <p className="text-xs text-slate-500 flex items-center mt-0.5">
                        <Phone className="w-3 h-3 mr-1 text-slate-400" />
                        <span className="font-mono">{r.customerPhone}</span>
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-slate-900 block">{r.billNumber}</span>
                    <span className="text-[10px] text-slate-500">Table: {r.tableNumber}</span>
                  </div>
                </div>

                <div className="p-2 bg-white rounded-lg border border-slate-200 flex justify-between items-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Total Bill</span>
                    <span className="font-mono font-bold text-slate-700">{formatCurrency(r.grandTotal)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Paid So Far</span>
                    <span className="font-mono font-bold text-emerald-700">{formatCurrency(paid)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-700 block uppercase font-bold">Balance Due</span>
                    <span className="font-mono font-bold text-amber-800">{formatCurrency(remaining)}</span>
                  </div>
                </div>

                {isSettlingThis ? (
                  <div className="p-2.5 bg-amber-50/80 border border-amber-300 rounded-xl space-y-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="number"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        placeholder="Amount"
                        max={remaining}
                        className="w-1/2 px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg font-mono font-bold text-slate-900"
                      />
                      <select
                        value={selectedMode}
                        onChange={(e) => setSelectedMode(e.target.value)}
                        className="w-1/2 px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg font-bold text-slate-900"
                      >
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="CARD">Card</option>
                      </select>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleSettle(r.id)}
                        disabled={loading}
                        className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg disabled:opacity-50"
                      >
                        {loading ? "Saving..." : "Confirm Payment"}
                      </button>
                      <button
                        onClick={() => setSettlingId(null)}
                        className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-400 flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => startSettling(r)}
                      className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg shadow-xs flex items-center space-x-1"
                    >
                      <CheckCircle className="w-3 h-3 mr-1" />
                      <span>Record Payment</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
