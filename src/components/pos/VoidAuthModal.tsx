"use client";

import React, { useState } from "react";
import { ShieldAlert, Delete } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";

interface VoidAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemName: string;
  itemId: string;
  onConfirmVoid: (itemId: string, pin: string, reason: string) => Promise<void>;
}

export const VoidAuthModal: React.FC<VoidAuthModalProps> = ({
  isOpen,
  onClose,
  itemName,
  itemId,
  onConfirmVoid,
}) => {
  const [pin, setPin] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + num);
      setError("");
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleVoid = async () => {
    if (pin.length < 4) {
      setError("PIN must be at least 4 digits");
      return;
    }
    if (!reason.trim()) {
      setError("Cancellation reason is required");
      return;
    }
    setLoading(true);
    try {
      await onConfirmVoid(itemId, pin, reason);
      setPin("");
      setReason("");
      setError("");
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid Admin PIN or void failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Manager PIN Authorization"
      description={`Voiding "${itemName}" in kitchen queue.`}
    >
      <div className="space-y-4">
        {/* PIN Dots Display */}
        <div className="flex justify-center items-center space-x-3 py-2">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className={`w-3.5 h-3.5 rounded-full border transition-all ${
                i < pin.length
                  ? "bg-rose-500 border-rose-400 scale-110"
                  : "border-slate-300 bg-slate-100"
              }`}
            />
          ))}
        </div>

        {error ? (
          <p
            id="void-error-msg"
            className="text-center text-xs text-rose-700 font-bold bg-rose-50 p-2.5 rounded-xl border border-rose-200"
          >
            {error}
          </p>
        ) : null}

        {/* Reason Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
            Reason for Cancellation
          </label>
          <input
            id="void-reason-input"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Wrong item, customer changed mind"
            className="w-full bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:border-amber-500 min-h-[44px] shadow-xs"
          />
        </div>

        {/* Touch Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => (
            <button
              key={n}
              id={`pin-btn-${n}`}
              type="button"
              onClick={() => handleKeyPress(n)}
              className="h-12 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-lg font-bold text-slate-800 tabular-nums transition-colors min-h-[48px] shadow-xs"
            >
              {n}
            </button>
          ))}
          <button
            id="pin-btn-clear"
            type="button"
            onClick={() => {
              setPin("");
              setError("");
            }}
            className="h-12 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600 uppercase transition-colors min-h-[48px]"
          >
            Clear
          </button>
          <button
            id="pin-btn-0"
            type="button"
            onClick={() => handleKeyPress("0")}
            className="h-12 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-lg font-bold text-slate-800 tabular-nums transition-colors min-h-[48px] shadow-xs"
          >
            0
          </button>
          <button
            id="pin-btn-delete"
            type="button"
            onClick={handleDelete}
            className="h-12 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors min-h-[48px]"
          >
            <Delete className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="pt-2">
          <Button
            id="authorize-void-btn"
            variant="danger"
            onClick={handleVoid}
            disabled={loading || pin.length < 4}
            isLoading={loading}
            className="w-full min-h-[50px] font-bold"
          >
            <ShieldAlert className="w-4 h-4 mr-2" strokeWidth={1.75} />
            Authorize Void Item
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
};
