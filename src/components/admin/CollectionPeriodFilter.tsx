"use client";

import React from "react";
import { Download, Calendar } from "lucide-react";
import { Button } from "@/components/ui/Button";

export type CollectionPeriod = "day" | "week" | "month" | "all" | "custom";

interface CollectionPeriodFilterProps {
  selectedPeriod: CollectionPeriod;
  onSelectPeriod: (period: CollectionPeriod) => void;
  selectedDate?: string;
  onSelectDate: (date: string) => void;
  isExporting: boolean;
  onExportCsv: () => void;
}

export const CollectionPeriodFilter: React.FC<CollectionPeriodFilterProps> = ({
  selectedPeriod,
  onSelectPeriod,
  selectedDate = "",
  onSelectDate,
  isExporting,
  onExportCsv,
}) => {
  const periods: { id: CollectionPeriod; label: string; sub: string }[] = [
    { id: "day", label: "Today", sub: "Day" },
    { id: "week", label: "This Week", sub: "7 Days" },
    { id: "month", label: "This Month", sub: "30 Days" },
    { id: "all", label: "All Time", sub: "History" },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 bg-white border border-slate-200 rounded-2xl shadow-sm">
      <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
        <div className="hidden sm:flex items-center text-xs font-semibold text-slate-500 mr-1 pl-1">
          <Calendar className="w-4 h-4 mr-1 text-amber-500" strokeWidth={1.75} />
          <span>Period:</span>
        </div>
        {periods.map((p) => {
          const isActive = selectedPeriod === p.id;
          return (
            <button
              key={p.id}
              id={`period-btn-${p.id}`}
              type="button"
              onClick={() => onSelectPeriod(p.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all min-h-[44px] flex items-center space-x-1 shrink-0 ${
                isActive
                  ? "bg-amber-500 text-slate-950 shadow-sm font-black"
                  : "bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300"
              }`}
            >
              <span>{p.label}</span>
              <span className={`text-[10px] uppercase font-semibold ${isActive ? "text-[#0F1115]/80" : "text-slate-500"}`}>
                ({p.sub})
              </span>
            </button>
          );
        })}

        {/* Specific Date Picker Input */}
        <div className="flex items-center space-x-1.5 pl-2 border-l border-slate-200">
          <span className="text-[11px] font-bold text-slate-500 hidden sm:inline">Pick Date:</span>
          <input
            id="admin-date-picker"
            type="date"
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className={`bg-slate-50 border rounded-xl px-2.5 py-2 text-xs font-bold font-mono min-h-[44px] focus:outline-none focus:border-amber-500 transition-all ${
              selectedPeriod === "custom"
                ? "border-amber-500 ring-2 ring-amber-400/30 text-amber-950 bg-amber-50/50"
                : "border-slate-200 text-slate-700"
            }`}
          />
        </div>
      </div>

      <Button
        id="download-csv-btn"
        variant="secondary"
        onClick={onExportCsv}
        disabled={isExporting}
        isLoading={isExporting}
        className="min-h-[44px] text-xs font-bold shrink-0 border-[#262A33] hover:border-amber-500/50 hover:text-amber-400 self-end lg:self-auto"
      >
        <Download className="w-4 h-4 mr-2 text-amber-500" strokeWidth={1.75} />
        <span>Export CSV {selectedDate ? `(${selectedDate})` : `(${selectedPeriod.toUpperCase()})`}</span>
      </Button>
    </div>
  );
};
