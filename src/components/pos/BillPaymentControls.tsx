"use client";

import React from "react";
import { Banknote, QrCode, CreditCard, BookUser } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { PaymentMode } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { useRestaurantConfig } from "@/hooks/useRestaurantConfig";

interface BillPaymentControlsProps {
  paymentMode: PaymentMode;
  onPaymentModeChange: (mode: PaymentMode) => void;
  cashTendered: string;
  onCashTenderedChange: (val: string) => void;
  customerName?: string;
  onCustomerNameChange?: (val: string) => void;
  customerPhone?: string;
  onCustomerPhoneChange?: (val: string) => void;
  partialPaidAmount?: string;
  onPartialPaidAmountChange?: (val: string) => void;
  partialPaymentMode?: "CASH" | "UPI" | "CARD";
  onPartialPaymentModeChange?: (mode: "CASH" | "UPI" | "CARD") => void;
  grandTotal: number;
}

export const BillPaymentControls: React.FC<BillPaymentControlsProps> = ({
  paymentMode,
  onPaymentModeChange,
  cashTendered,
  onCashTenderedChange,
  customerName = "",
  onCustomerNameChange,
  customerPhone = "",
  onCustomerPhoneChange,
  partialPaidAmount = "",
  onPartialPaidAmountChange,
  partialPaymentMode = "CASH",
  onPartialPaymentModeChange,
  grandTotal,
}) => {
  const tenderedNum = parseFloat(cashTendered) || 0;
  const changeDue = Math.max(0, tenderedNum - grandTotal);
  const partialNum = parseFloat(partialPaidAmount) || 0;
  const remainingUdhari = Math.max(0, grandTotal - partialNum);

  const restaurantConfig = useRestaurantConfig();
  const upiPayload = `upi://pay?pa=${encodeURIComponent(restaurantConfig.upiId)}&pn=${encodeURIComponent(restaurantConfig.upiName)}&am=${grandTotal.toFixed(2)}&cu=INR&tn=Fast+N+Fresh+Bill`;

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
          Payment Mode
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: "CASH", label: "Cash", icon: Banknote },
            { id: "UPI", label: "UPI / QR", icon: QrCode },
            { id: "CARD", label: "Card EDC", icon: CreditCard },
            { id: "UDHARI", label: "Udhari", icon: BookUser },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              id={`payment-mode-${id.toLowerCase()}`}
              type="button"
              onClick={() => onPaymentModeChange(id as PaymentMode)}
              className={`flex items-center justify-center space-x-1.5 p-2.5 rounded-xl border font-bold text-xs sm:text-sm transition-all min-h-[48px] ${
                paymentMode === id
                  ? "bg-amber-500 border-amber-500 text-slate-950 shadow-sm font-black"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 shadow-xs"
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic High-Contrast UPI QR Card */}
      {paymentMode === "UPI" && (
        <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-md space-y-2 text-slate-900 animate-in fade-in zoom-in-95 duration-150">
          <QRCodeSVG value={upiPayload} size={160} level="H" includeMargin={true} />
          <div className="text-center">
            <span className="text-[11px] font-bold text-slate-700 block">
              Scan with Google Pay • PhonePe • Paytm • Any UPI
            </span>
            <span className="text-xl font-black font-mono tabular-nums text-slate-950 block mt-0.5">
              {formatCurrency(grandTotal)}
            </span>
          </div>
        </div>
      )}

      {/* Udhari with Partial Payment Option */}
      {paymentMode === "UDHARI" && (
        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
          <div className="flex items-center space-x-2 text-amber-800 text-xs font-bold">
            <BookUser className="w-4 h-4 shrink-0 text-amber-700" strokeWidth={1.75} />
            <span>Record Customer Credit (Udhari)</span>
          </div>
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="udhari-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => onCustomerNameChange && onCustomerNameChange(e.target.value)}
                placeholder="Enter customer name..."
                required
                className="w-full bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 min-h-[44px] shadow-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Phone Number (Optional)
              </label>
              <input
                id="udhari-customer-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => onCustomerPhoneChange && onCustomerPhoneChange(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 px-3 py-2.5 rounded-xl text-sm font-mono focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 min-h-[44px] shadow-xs"
              />
            </div>

            {/* Partial Payment Now Controls */}
            <div className="p-3 bg-white border border-amber-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-800">Paying Partial Amount Now?</span>
                <span className="text-[10px] text-slate-500">Optional</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="udhari-partial-amount"
                  type="number"
                  value={partialPaidAmount}
                  onChange={(e) => onPartialPaidAmountChange && onPartialPaidAmountChange(e.target.value)}
                  placeholder="₹ Paid now (e.g. 200)"
                  min="0"
                  max={grandTotal - 1}
                  className="bg-slate-50 border border-slate-300 text-slate-900 px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                />
                <select
                  id="udhari-partial-mode"
                  value={partialPaymentMode}
                  onChange={(e) => onPartialPaymentModeChange && onPartialPaymentModeChange(e.target.value as any)}
                  className="bg-slate-50 border border-slate-300 text-slate-800 px-2.5 py-1.5 rounded-lg text-xs font-bold focus:outline-none focus:border-amber-500"
                >
                  <option value="CASH">via Cash</option>
                  <option value="UPI">via UPI</option>
                  <option value="CARD">via Card</option>
                </select>
              </div>
              {partialNum > 0 && (
                <div className="flex justify-between text-xs pt-1 border-t border-slate-100 font-bold">
                  <span className="text-slate-600">Remaining to Udhari:</span>
                  <span className="text-amber-800 font-mono">{formatCurrency(remainingUdhari)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {paymentMode === "CASH" && (
        <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Cash Tendered
            </label>
            <input
              id="cash-tendered-input"
              type="number"
              value={cashTendered}
              onChange={(e) => onCashTenderedChange(e.target.value)}
              placeholder="0.00"
              className="w-full bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 px-3 py-2.5 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-amber-500 min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
              Change Due
            </label>
            <span id="change-return-val" className="block text-base font-mono font-bold text-emerald-600 pt-2 tabular-nums">
              {formatCurrency(changeDue)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
