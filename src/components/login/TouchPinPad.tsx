"use client";

import React from "react";
import { Delete, RotateCcw } from "lucide-react";

interface TouchPinPadProps {
  pin: string;
  onKey: (n: string) => void;
  onClear: () => void;
  onBackspace: () => void;
}

export const TouchPinPad: React.FC<TouchPinPadProps> = ({
  pin,
  onKey,
  onClear,
  onBackspace,
}) => {
  return (
    <div className="space-y-4">
      {/* PIN Indicator Dots */}
      <div className="flex justify-center items-center space-x-3.5 py-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full border-2 transition-all ${
              i < pin.length
                ? "bg-amber-500 border-amber-600 scale-110 shadow-sm"
                : "border-slate-300 bg-slate-100"
            }`}
          />
        ))}
      </div>

      {/* Numeric Keypad for Touch Terminals */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onKey(n)}
            className="h-13 rounded-2xl bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 hover:border-slate-300 text-xl font-black text-slate-900 tabular-nums shadow-xs transition-all active:scale-95 min-h-[50px] flex items-center justify-center select-none"
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          onClick={onClear}
          className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 border border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900 shadow-xs transition-all active:scale-95 min-h-[50px] flex items-center justify-center space-x-1 select-none"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          onClick={() => onKey("0")}
          className="h-13 rounded-2xl bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 hover:border-slate-300 text-xl font-black text-slate-900 tabular-nums shadow-xs transition-all active:scale-95 min-h-[50px] flex items-center justify-center select-none"
        >
          0
        </button>
        <button
          type="button"
          onClick={onBackspace}
          aria-label="Backspace"
          className="h-13 rounded-2xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 shadow-xs transition-all active:scale-95 min-h-[50px] select-none"
        >
          <Delete className="w-5 h-5" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
};
