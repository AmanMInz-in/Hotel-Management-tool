"use client";

import React, { useState } from "react";
import { ShoppingBag, Search, CheckCircle2, XCircle, Clock, BookUser } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface OrderRecord {
  id: string;
  orderNumber: string;
  tableNumber: string;
  waiterName: string;
  customerName?: string | null;
  customerPhone?: string | null;
  status: string;
  grandTotal: number;
  paymentMode: string;
  isUdhari?: boolean;
  itemsSummary: string;
  createdAt: string;
}

interface AllOrdersCardProps {
  orders: OrderRecord[];
}

export const AllOrdersCard: React.FC<AllOrdersCardProps> = ({ orders }) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.tableNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.waiterName.toLowerCase().includes(search.toLowerCase()) ||
      (o.customerName && o.customerName.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === "ALL") return true;
    if (statusFilter === "COMPLETED") return o.status === "COMPLETED" && !o.isUdhari;
    if (statusFilter === "UDHARI") return o.isUdhari || o.paymentMode === "UDHARI";
    if (statusFilter === "CANCELLED") return o.status === "CANCELLED";
    return true;
  });

  const getStatusBadge = (status: string, isUdhari?: boolean) => {
    if (isUdhari) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center space-x-1">
          <BookUser className="w-3 h-3 mr-0.5" />
          <span>Udhari</span>
        </span>
      );
    }
    switch (status) {
      case "COMPLETED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3 mr-0.5" />
            <span>Completed</span>
          </span>
        );
      case "CANCELLED":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 flex items-center space-x-1">
            <XCircle className="w-3 h-3 mr-0.5" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300 flex items-center space-x-1">
            <Clock className="w-3 h-3 mr-0.5" />
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
            <ShoppingBag className="w-4 h-4" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">All Individual Orders</h2>
            <p className="text-xs text-slate-500">
              Total {orders.length} orders recorded in this period
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search order, table, customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 w-48 sm:w-56"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs text-slate-700 font-bold rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">All ({orders.length})</option>
            <option value="COMPLETED">Completed</option>
            <option value="UDHARI">Udhari</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="pb-2.5">Order / Table</th>
              <th className="pb-2.5">Server</th>
              <th className="pb-2.5">Customer</th>
              <th className="pb-2.5">Items</th>
              <th className="pb-2.5">Payment</th>
              <th className="pb-2.5">Status</th>
              <th className="pb-2.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                  No orders found for this period.
                </td>
              </tr>
            ) : (
              filteredOrders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3">
                    <span className="font-bold text-slate-900 block font-mono">{o.orderNumber}</span>
                    <span className="text-[11px] text-slate-500 block">
                      Table {o.tableNumber} • {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} {new Date(o.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </td>
                  <td className="py-3 text-slate-700 font-medium">{o.waiterName}</td>
                  <td className="py-3">
                    {o.customerName ? (
                      <div>
                        <span className="font-bold text-slate-900 block">{o.customerName}</span>
                        {o.customerPhone && (
                          <span className="text-[10px] text-slate-400 font-mono block">{o.customerPhone}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Walk-in</span>
                    )}
                  </td>
                  <td className="py-3 max-w-xs truncate text-slate-600" title={o.itemsSummary}>
                    {o.itemsSummary}
                  </td>
                  <td className="py-3 font-semibold text-slate-700">{o.paymentMode}</td>
                  <td className="py-3">{getStatusBadge(o.status, o.isUdhari)}</td>
                  <td className="py-3 text-right font-black font-mono text-slate-900 tabular-nums text-sm">
                    {formatCurrency(o.grandTotal)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
