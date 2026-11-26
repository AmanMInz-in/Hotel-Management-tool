"use client";

import React, { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { AlertTriangle, XCircle, ShieldAlert } from "lucide-react";

interface CancelOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  tableNumber: string;
  onConfirmCancel: (orderId: string, reason: string) => Promise<void>;
}

export const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  isOpen,
  onClose,
  orderId,
  tableNumber,
  onConfirmCancel,
}) => {
  const [reason, setReason] = useState<string>("Customer requested cancellation");
  const [customReason, setCustomReason] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const presetReasons = [
    "Customer requested cancellation",
    "Guest walked out / Left",
    "Ordered by mistake / Duplicate",
    "Kitchen delay / Item unavailable",
    "Other reason",
  ];

  const handleCancel = async () => {
    const finalReason = reason === "Other reason" ? customReason.trim() : reason;
    if (!finalReason) {
      setError("Please specify a cancellation reason");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onConfirmCancel(orderId, finalReason);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to cancel order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={`Cancel Order • Table ${tableNumber}`}
      description="This will cancel the active order and release the table back to Available."
      maxHeight="max-h-[85dvh]"
    >
      <div className="space-y-4 py-2">
        <div className="flex items-start space-x-3 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" strokeWidth={1.75} />
          <div className="space-y-1">
            <span className="font-bold block text-sm">Are you sure you want to cancel this order?</span>
            <span className="text-rose-700 block">
              All active items will be voided, the kitchen ticket will be removed, and Table {tableNumber} will become Available.
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Select Cancellation Reason
          </label>
          <div className="space-y-2">
            {presetReasons.map((r) => (
              <label
                key={r}
                className={`flex items-center space-x-3 p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                  reason === r
                    ? "bg-rose-50 border-rose-400 text-rose-950 font-bold"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="cancelReason"
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="accent-rose-600 w-4 h-4"
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
        </div>

        {reason === "Other reason" && (
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Custom Reason *
            </label>
            <input
              type="text"
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Explain reason for cancellation..."
              className="w-full bg-white border border-slate-300 text-slate-900 px-3 py-2.5 rounded-xl text-xs focus:outline-none focus:border-rose-500"
            />
          </div>
        )}

        {error && (
          <div className="p-3 bg-rose-100 border border-rose-300 text-rose-800 text-xs rounded-xl font-semibold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={loading} className="w-full">
            Keep Order
          </Button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            className="w-full min-h-[48px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-sm transition-all"
          >
            <XCircle className="w-4 h-4" strokeWidth={1.75} />
            <span>{loading ? "Cancelling..." : "Confirm Cancel Order"}</span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
