"use client";

import React, { useState } from "react";
import { Split, Users, ListFilter } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface BillSplitControlsProps {
  grandTotal: number;
  splitCount: number;
  onSplitCountChange: (count: number) => void;
}

export const BillSplitControls: React.FC<BillSplitControlsProps> = ({
  grandTotal,
  splitCount,
  onSplitCountChange,
}) => {
  const [splitMode, setSplitMode] = useState<"equal" | "item_wise">("equal");

  const perPerson = Math.ceil(grandTotal / Math.max(1, splitCount));

  return (
    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
          <Split className="w-3.5 h-3.5 mr-1.5 text-amber-500" strokeWidth={1.75} />
          Bill Splitting
        </label>
        <div className="flex bg-white p-0.5 rounded-lg border border-slate-200 text-xs shadow-xs">
          <button
            type="button"
            onClick={() => setSplitMode("equal")}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
              splitMode === "equal"
                ? "bg-amber-50 text-amber-800 font-bold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Users className="w-3 h-3 inline mr-1" strokeWidth={1.75} />
            Equal
          </button>
          <button
            type="button"
            onClick={() => setSplitMode("item_wise")}
            className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
              splitMode === "item_wise"
                ? "bg-amber-50 text-amber-800 font-bold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <ListFilter className="w-3 h-3 inline mr-1" strokeWidth={1.75} />
            Item-wise
          </button>
        </div>
      </div>

      {splitMode === "equal" ? (
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center space-x-1.5">
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <button
                key={count}
                id={`split-btn-${count}`}
                type="button"
                onClick={() => onSplitCountChange(count)}
                className={`w-10 h-10 rounded-lg font-mono font-bold text-xs transition-all tabular-nums ${
                  splitCount === count
                    ? "bg-amber-500 text-slate-950 shadow-sm font-black"
                    : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-xs"
                }`}
              >
                {count}P
              </button>
            ))}
          </div>
          <div className="text-right shrink-0">
            <span id="split-summary-diners" className="text-xs font-semibold text-slate-500 block">
              {splitCount} {splitCount === 1 ? "Diner" : "Diners"}
            </span>
            <span id="split-summary-amount" className="text-sm font-mono font-bold text-amber-600 tabular-nums">
              {formatCurrency(perPerson)} /ea
            </span>
          </div>
        </div>
      ) : (
        <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-700 shadow-xs">
          <p className="font-semibold text-slate-800">Item-wise Split Mode Active</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Diners settle item-by-item at terminal or scan table QR to pay individual shares.
          </p>
        </div>
      )}
    </div>
  );
};
