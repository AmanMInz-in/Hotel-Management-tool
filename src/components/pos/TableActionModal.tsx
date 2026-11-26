"use client";

import React from "react";
import { PlusCircle, ArrowRightLeft, GitMerge, Receipt, CheckCircle, ArrowRight, XCircle } from "lucide-react";
import { RestaurantTableDTO } from "@/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";

interface TableActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  table: RestaurantTableDTO | null;
  onOpenOrder: (tableId: string) => void;
  onStartTransfer: () => void;
  onStartMerge: () => void;
  onRequestBill: (tableId: string) => void;
  onStartSettlement: () => void;
  onReleaseCleaning: (tableId: string) => void;
  onCancelOrder?: (orderId: string, tableNumber: string) => void;
}

export const TableActionModal: React.FC<TableActionModalProps> = ({
  isOpen,
  onClose,
  table,
  onOpenOrder,
  onStartTransfer,
  onStartMerge,
  onRequestBill,
  onStartSettlement,
  onReleaseCleaning,
  onCancelOrder,
}) => {
  if (!table) return null;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={`Table ${table.tableNumber} Operations`}
      description={`Status: ${table.status.replace("_", " ")} • Capacity: ${table.capacity} Persons`}
    >
      <div className="space-y-3.5">
        {table.activeOrder ? (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-sm">
            <div>
              <span className="text-slate-500 block text-xs">Active Session</span>
              <span className="text-sm font-bold text-slate-800 tabular-nums">
                {table.activeOrder.items?.length || 0} items ordered
              </span>
            </div>
            <span className="text-lg font-bold text-emerald-600 font-mono tabular-nums">
              {formatCurrency(table.activeOrder.subtotal)}
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-2 pt-1">
          {table.status === "AVAILABLE" && (
            <Button
              variant="primary"
              onClick={() => onOpenOrder(table.id)}
              className="w-full justify-between"
            >
              <div className="flex items-center">
                <PlusCircle className="w-5 h-5 mr-2" strokeWidth={1.75} />
                <span>Seat Diners & Place Order</span>
              </div>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          )}

          {table.status === "OCCUPIED" && (
            <>
              <Button
                variant="primary"
                onClick={() => onOpenOrder(table.id)}
                className="w-full justify-between"
              >
                <div className="flex items-center">
                  <PlusCircle className="w-5 h-5 mr-2" strokeWidth={1.75} />
                  <span>Order Items / Add-ons</span>
                </div>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={onStartTransfer} className="text-xs">
                  <ArrowRightLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
                  Transfer Table
                </Button>
                <Button variant="secondary" onClick={onStartMerge} className="text-xs">
                  <GitMerge className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
                  Merge Table
                </Button>
              </div>

              <Button
                variant="secondary"
                onClick={() => onRequestBill(table.id)}
                className="w-full justify-between"
              >
                <div className="flex items-center">
                  <Receipt className="w-5 h-5 mr-2 text-slate-400" strokeWidth={1.75} />
                  <span>Request Customer Bill</span>
                </div>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Button>

              <Button
                variant="primary"
                onClick={onStartSettlement}
                className="w-full justify-between"
              >
                <div className="flex items-center">
                  <CheckCircle className="w-5 h-5 mr-2" strokeWidth={1.75} />
                  <span>Settle Bill & Payment</span>
                </div>
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Button>

              <button
                type="button"
                onClick={() => {
                  if (table.activeOrderId && onCancelOrder) {
                    onCancelOrder(table.activeOrderId, table.tableNumber);
                  }
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors min-h-[44px]"
              >
                <div className="flex items-center">
                  <XCircle className="w-4 h-4 mr-2 text-rose-600" strokeWidth={1.75} />
                  <span>Cancel Active Order</span>
                </div>
                <ArrowRight className="w-4 h-4 text-rose-400" strokeWidth={1.75} />
              </button>
            </>
          )}

          {table.status === "BILL_REQUESTED" && (
            <Button
              variant="primary"
              onClick={onStartSettlement}
              className="w-full justify-between"
            >
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 mr-2" strokeWidth={1.75} />
                <span>Settle Payment Now</span>
              </div>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          )}

          {table.status === "CLEANING" && (
            <Button
              id="mark-available-btn"
              variant="primary"
              onClick={() => onReleaseCleaning(table.id)}
              className="w-full justify-center"
            >
              <CheckCircle className="w-5 h-5 mr-2" strokeWidth={1.75} />
              Mark Cleaned & Available
            </Button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
