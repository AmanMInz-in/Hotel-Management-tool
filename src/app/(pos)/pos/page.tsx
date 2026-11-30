"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { BellRing, X } from "lucide-react";
import { RestaurantTableDTO, SectionDTO } from "@/types";
import { TableGrid } from "@/components/pos/TableGrid";
import { TableActionModal } from "@/components/pos/TableActionModal";
import { TableTransferModal } from "@/components/pos/TableTransferModal";
import { TableMergeModal } from "@/components/pos/TableMergeModal";
import { CancelOrderModal } from "@/components/pos/CancelOrderModal";
import { BillPreviewModal } from "@/components/pos/BillPreviewModal";
import { ReceiptPrintView } from "@/components/shared/ReceiptPrintView";
import { MobileAppBar } from "@/components/shared/MobileAppBar";
import { MobileBottomNav } from "@/components/shared/MobileBottomNav";
import { playAlertSound } from "@/components/shared/AudioAlerts";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";
import { useTableOperations } from "@/hooks/useTableOperations";
import { getTablesWithSections } from "@/lib/supabase/tables";
import { cancelOrder } from "@/lib/supabase/orders";

export default function WaiterPOSPage() {
  const router = useRouter();
  const [sections, setSections] = useState<SectionDTO[]>([]);
  const [tables, setTables] = useState<RestaurantTableDTO[]>([]);
  const [selectedTable, setSelectedTable] = useState<RestaurantTableDTO | null>(null);
  const [activeModal, setActiveModal] = useState<"action" | "transfer" | "merge" | "bill" | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{ orderId: string; tableNumber: string } | null>(null);
  const [readyNotification, setReadyNotification] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const data = await getTablesWithSections();
      setSections(data.sections);
      setTables(data.tables);
    } catch (e) {
      console.error("Failed to load tables:", e);
    }
  }, []);

  const ops = useTableOperations(loadData);

  const handleConfirmCancelOrder = async (orderId: string, reason: string) => {
    await cancelOrder(orderId, reason);
    await loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time table and order sync across all devices
  useSupabaseRealtime(
    ["RestaurantTable", "Order", "OrderItem", "Bill", "MenuItem"],
    (payload) => {
      if (payload?.table === "OrderItem" && payload?.new?.status === "READY_TO_SERVE") {
        playAlertSound("ready_to_serve");
        setReadyNotification("An item is READY TO SERVE in kitchen!");
      }
      loadData();
    }
  );

  const handleTableClick = (table: RestaurantTableDTO) => {
    setSelectedTable(table);
    setActiveModal("action");
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] flex flex-col pb-20 select-none">
      <MobileAppBar
        title="Fast N Fresh Cafe"
        subtitle="Floor Tables • Waiter POS"
        roleBadge="Waiter"
        showBack={false}
      />

      {readyNotification && (
        <div
          id="ready-to-serve-alert"
          className="mx-3 mt-2.5 flex items-center justify-between px-3.5 py-2.5 bg-emerald-950/90 border border-emerald-500/50 rounded-xl text-emerald-300 text-xs font-bold shadow-lg animate-bounce"
        >
          <div className="flex items-center space-x-2">
            <BellRing className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={2} />
            <span>{readyNotification}</span>
          </div>
          <button
            onClick={() => setReadyNotification(null)}
            className="p-1 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>
      )}

      <main className="flex-1 p-3 sm:p-5 max-w-4xl mx-auto w-full">
        <TableGrid sections={sections} tables={tables} onSelectTable={handleTableClick} />
      </main>

      <TableActionModal
        isOpen={activeModal === "action"}
        onClose={() => setActiveModal(null)}
        table={selectedTable}
        onOpenOrder={(tableId) => router.push(`/pos/order/${tableId}`)}
        onStartTransfer={() => setActiveModal("transfer")}
        onStartMerge={() => setActiveModal("merge")}
        onRequestBill={(tId) => { ops.requestBill(tId); setActiveModal(null); }}
        onStartSettlement={() => setActiveModal("bill")}
        onReleaseCleaning={(tId) => { ops.releaseCleaning(tId); setActiveModal(null); }}
        onCancelOrder={(orderId, tNum) => { setActiveModal(null); setCancelTarget({ orderId, tableNumber: tNum }); }}
      />

      <TableTransferModal
        isOpen={activeModal === "transfer"}
        onClose={() => setActiveModal(null)}
        sourceTable={selectedTable}
        availableTables={tables.filter((t) => t.status === "AVAILABLE")}
        onTransfer={ops.transferTable}
      />

      <TableMergeModal
        isOpen={activeModal === "merge"}
        onClose={() => setActiveModal(null)}
        primaryTable={selectedTable}
        otherTables={tables.filter((t) => t.status === "OCCUPIED")}
        onMerge={ops.mergeTable}
      />

      {selectedTable?.activeOrder && (
        <BillPreviewModal
          isOpen={activeModal === "bill"}
          onClose={() => setActiveModal(null)}
          tableNumber={selectedTable.tableNumber}
          orderId={selectedTable.activeOrder.id}
          subtotal={selectedTable.activeOrder.subtotal}
          onSettle={ops.settleBill}
        />
      )}

      <ReceiptPrintView
        isOpen={Boolean(ops.receipt)}
        onClose={() => ops.setReceipt(null)}
        receiptData={ops.receipt}
      />

      {cancelTarget && (
        <CancelOrderModal
          isOpen={Boolean(cancelTarget)}
          onClose={() => setCancelTarget(null)}
          orderId={cancelTarget.orderId}
          tableNumber={cancelTarget.tableNumber}
          onConfirmCancel={handleConfirmCancelOrder}
        />
      )}

      <MobileBottomNav role="WAITER" readyCount={readyNotification ? 1 : 0} />
    </div>
  );
}
