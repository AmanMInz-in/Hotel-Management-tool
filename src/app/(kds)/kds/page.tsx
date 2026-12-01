"use client";

import React, { useState, useEffect, useCallback } from "react";
import { OrderDTO, OrderItemDTO, ItemStatus } from "@/types";
import { KDSTicketCard } from "@/components/kds/KDSTicketCard";
import { VoidAuthModal } from "@/components/pos/VoidAuthModal";
import { MobileAppBar } from "@/components/shared/MobileAppBar";
import { MobileBottomNav } from "@/components/shared/MobileBottomNav";
import { ChefHat, Volume2, VolumeX, BellRing, X } from "lucide-react";
import { playAlertSound } from "@/components/shared/AudioAlerts";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";
import { getKDSTickets, updateItemStatus, bumpKDSTicket, voidOrderItem } from "@/lib/supabase/kds";

export default function KDSPage() {
  const [tickets, setTickets] = useState<OrderDTO[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voidTarget, setVoidTarget] = useState<OrderItemDTO | null>(null);
  const [newOrderNotice, setNewOrderNotice] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    try {
      const data = await getKDSTickets();
      setTickets(data);
    } catch (e) {
      console.error("KDS loadTickets error:", e);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  // Real-time kitchen queue stream directly from Supabase
  useSupabaseRealtime(["Order", "OrderItem"], (payload) => {
    if (payload?.eventType === "INSERT") {
      if (soundEnabled) playAlertSound("new_order");
      setNewOrderNotice("New order request received from Waiter!");
    }
    loadTickets();
  });

  const handleItemStatusChange = async (itemId: string, newStatus: ItemStatus) => {
    await updateItemStatus(itemId, newStatus);
    loadTickets();
  };

  const handleBumpTicket = async (orderId: string) => {
    await bumpKDSTicket(orderId);
    loadTickets();
  };

  const handleConfirmVoid = async (itemId: string, pin: string, reason: string) => {
    await voidOrderItem(itemId, pin, reason);
    loadTickets();
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] flex flex-col pb-20 select-none">
      <MobileAppBar
        title="Fast N Fresh Cafe"
        subtitle={`Kitchen Queue • ${tickets.length} Active`}
        roleBadge="Kitchen"
        showBack={false}
        rightAction={
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 hover:text-amber-600 active:scale-95 transition-all shadow-xs"
            title={soundEnabled ? "Mute Kitchen Chime" : "Enable Kitchen Chime"}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-500" strokeWidth={1.75} />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
            )}
          </button>
        }
      />

      <main className="flex-1 p-3 sm:p-5 max-w-5xl mx-auto w-full space-y-3">
        {newOrderNotice && (
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-amber-950/90 border border-amber-400 rounded-xl text-amber-200 text-xs font-bold shadow-lg animate-bounce">
            <div className="flex items-center space-x-2">
              <BellRing className="w-4 h-4 text-amber-400 shrink-0" strokeWidth={2} />
              <span>{newOrderNotice}</span>
            </div>
            <button onClick={() => setNewOrderNotice(null)} className="p-1 text-amber-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-80 text-slate-500 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-sm">
              <ChefHat className="w-8 h-8 text-amber-500" strokeWidth={1.75} />
            </div>
            <p className="text-base font-bold text-slate-800">No active tickets in queue</p>
            <p className="text-xs text-slate-500">Orders placed by servers appear here in real time.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {tickets.map((ticket) => (
              <KDSTicketCard
                key={ticket.id}
                order={ticket}
                onItemStatusChange={handleItemStatusChange}
                onRequestVoid={setVoidTarget}
                onBumpTicket={handleBumpTicket}
              />
            ))}
          </div>
        )}
      </main>

      {voidTarget && (
        <VoidAuthModal
          isOpen={Boolean(voidTarget)}
          onClose={() => setVoidTarget(null)}
          itemId={voidTarget.id}
          itemName={voidTarget.menuItemName || "Item"}
          onConfirmVoid={handleConfirmVoid}
        />
      )}

      <MobileBottomNav role="KITCHEN" />
    </div>
  );
}
