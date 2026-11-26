"use client";

import React from "react";
import { ShieldX, Flame } from "lucide-react";
import { OrderItemDTO } from "@/types";
import { formatCurrency } from "@/lib/utils";

interface ActiveOrderItemsListProps {
  items: OrderItemDTO[];
  subtotal: number;
  onVoidItem: (item: OrderItemDTO) => void;
}

export const ActiveOrderItemsList: React.FC<ActiveOrderItemsListProps> = ({
  items,
  subtotal,
  onVoidItem,
}) => {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PREPARING":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "READY_TO_SERVE":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "SERVED":
        return "bg-slate-100 text-slate-500 border-slate-200";
      case "VOIDED":
        return "bg-rose-50 text-rose-700 line-through border-rose-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-2.5 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2">
          <Flame className="w-4 h-4 text-amber-500" strokeWidth={1.75} />
          <span className="font-bold text-slate-800">Active Dishes in Kitchen</span>
          <span className="text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 tabular-nums">
            {items.filter((i) => i.status !== "VOIDED").length} active
          </span>
        </div>
        <span className="font-bold text-emerald-600 text-xs font-mono tabular-nums">
          Current Total: {formatCurrency(subtotal)}
        </span>
      </div>

      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
        {items.map((it) => (
          <div
            key={it.id}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs whitespace-nowrap transition-all ${
              it.status === "VOIDED"
                ? "opacity-50 bg-slate-50 border-slate-200"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <span className="font-bold text-slate-900 tabular-nums">{it.quantity}x</span>
            <span className={it.status === "VOIDED" ? "line-through text-slate-400" : "text-slate-800"}>
              {it.menuItemName}
            </span>

            {it.isAddon && (
              <span className="text-[9px] font-bold uppercase px-1 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
                R{it.roundNumber}
              </span>
            )}

            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border ${getStatusBadge(it.status)}`}>
              {it.status.replace("_", " ")}
            </span>

            {it.status !== "VOIDED" && (
              <button
                type="button"
                onClick={() => onVoidItem(it)}
                title={it.status === "PREPARING" ? "Requires Admin PIN" : "Cancel item"}
                className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors min-h-[28px] min-w-[28px] flex items-center justify-center"
              >
                <ShieldX className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
