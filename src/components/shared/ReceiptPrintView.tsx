"use client";

import React from "react";
import { Printer, Check } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";
import { printThermal85mmReceipt } from "@/lib/thermal-printer";
import { useRestaurantConfig } from "@/hooks/useRestaurantConfig";

export interface ReceiptData {
  billNumber: string;
  tableNumber: string;
  orderNumber: string;
  items: Array<{ name: string; quantity: number; unitPrice: number }>;
  subtotal: number;
  discountAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  grandTotal: number;
  paymentMode: string;
  settledAt: string;
  customerName?: string | null;
  customerPhone?: string | null;
  isUdhari?: boolean;
  paidAmount?: number;
  pendingUdhariAmount?: number;
}

interface ReceiptPrintViewProps {
  isOpen: boolean;
  onClose: () => void;
  receiptData: ReceiptData | null;
}

export const ReceiptPrintView: React.FC<ReceiptPrintViewProps> = ({
  isOpen,
  onClose,
  receiptData,
}) => {
  const restaurantConfig = useRestaurantConfig();
  if (!receiptData) return null;

  const handlePrint = () => {
    printThermal85mmReceipt(receiptData, restaurantConfig);
  };

  const hasPartialUdhari =
    receiptData.isUdhari &&
    receiptData.paidAmount !== undefined &&
    receiptData.paidAmount > 0;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Settlement Receipt"
      description="85mm thermal billing slip & customer voucher."
    >
      <div className="space-y-4">
        {/* Thermal Slip Receipt Preview */}
        <div
          id="thermal-receipt-slip"
          className="bg-white text-black p-4 rounded-lg font-mono text-xs space-y-2.5 leading-relaxed border border-slate-200 max-w-[85mm] mx-auto shadow-inner"
        >
          {/* Header */}
          <div className="text-center border-b border-dashed border-gray-500 pb-2.5">
            <h4 className="text-sm font-black tracking-wider uppercase">
              {restaurantConfig.name}
            </h4>
            <p className="text-[10px] text-gray-700">{restaurantConfig.tagline}</p>
            <p className="text-[10px] text-gray-600">GSTIN: {restaurantConfig.gstin} {restaurantConfig.phone ? `• Tel: ${restaurantConfig.phone}` : ""}</p>
          </div>

          {/* Metadata */}
          <div className="flex justify-between text-[11px] font-semibold">
            <span>Bill: {receiptData.billNumber}</span>
            <span>Table: {receiptData.tableNumber}</span>
          </div>
          <div className="text-[10px] text-gray-600">
            {new Date(receiptData.settledAt).toLocaleString()}
          </div>

          {receiptData.customerName ? (
            <div className="flex justify-between text-[11px] font-bold border-t border-b border-dashed border-gray-400 py-1 text-slate-900">
              <span>Customer: {receiptData.customerName}</span>
              {receiptData.customerPhone ? <span>{receiptData.customerPhone}</span> : null}
            </div>
          ) : null}

          {/* Items Table */}
          <div className="border-t border-b border-dashed border-gray-500 py-1.5 space-y-1">
            <div className="flex justify-between font-bold text-[11px]">
              <span className="w-1/2">ITEM</span>
              <span className="w-1/4 text-center">QTY x RATE</span>
              <span className="w-1/4 text-right">AMT</span>
            </div>
            {receiptData.items.map((it, idx) => (
              <div key={idx} className="flex justify-between text-[11px]">
                <span className="truncate w-1/2">{it.name}</span>
                <span className="w-1/4 text-center">{it.quantity} x {it.unitPrice}</span>
                <span className="w-1/4 text-right">{formatCurrency(it.quantity * it.unitPrice)}</span>
              </div>
            ))}
          </div>

          {/* Financial Breakdown */}
          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{formatCurrency(receiptData.subtotal)}</span>
            </div>
            {receiptData.discountAmount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount:</span>
                <span>-{formatCurrency(receiptData.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-700">
              <span>CGST (2.5%):</span>
              <span>{formatCurrency(receiptData.cgstAmount)}</span>
            </div>
            <div className="flex justify-between text-gray-700">
              <span>SGST (2.5%):</span>
              <span>{formatCurrency(receiptData.sgstAmount)}</span>
            </div>
            <div className="flex justify-between font-black text-sm pt-1 border-t border-dashed border-gray-500">
              <span>GRAND TOTAL:</span>
              <span>{formatCurrency(receiptData.grandTotal)}</span>
            </div>

            {/* Payment Details */}
            {hasPartialUdhari ? (
              <div className="pt-1.5 border-t border-dashed border-gray-400 space-y-0.5">
                <div className="flex justify-between text-emerald-800 font-bold">
                  <span>Paid Now ({receiptData.paymentMode}):</span>
                  <span>{formatCurrency(receiptData.paidAmount || 0)}</span>
                </div>
                <div className="flex justify-between text-amber-900 font-bold">
                  <span>Balance Udhari (Credit):</span>
                  <span>{formatCurrency(receiptData.pendingUdhariAmount || 0)}</span>
                </div>
              </div>
            ) : (
              <div className="flex justify-between text-[11px] pt-1 border-t border-dashed border-gray-400">
                <span>Payment Mode:</span>
                <span className={`font-bold ${receiptData.paymentMode === "UDHARI" ? "text-amber-800" : ""}`}>
                  {receiptData.paymentMode === "UDHARI" ? "UDHARI (Full Credit)" : receiptData.paymentMode}
                </span>
              </div>
            )}
          </div>

          {/* Footer Note */}
          <div className="text-center text-[10px] border-t border-dashed border-gray-500 pt-2.5 text-gray-700">
            Thank you for dining with Fast N Fresh Cafe!
          </div>
        </div>

        {/* Action Buttons: Hidden on thermal print */}
        <div className="flex items-center space-x-2 pt-2 no-print">
          <Button id="close-receipt-btn" variant="outline" onClick={onClose} className="w-1/2 min-h-[48px]">
            <Check className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
            Done
          </Button>
          <Button id="print-receipt-btn" variant="primary" onClick={handlePrint} className="w-1/2 min-h-[48px] font-bold">
            <Printer className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
            Print Receipt
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
};
