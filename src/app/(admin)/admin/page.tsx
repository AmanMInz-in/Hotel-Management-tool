"use client";

import React, { useState, useEffect, useCallback } from "react";
import { TrendingUp, Receipt, CreditCard, CalendarCheck } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { TopSellingDishesCard } from "@/components/admin/TopSellingDishesCard";
import { RecentSettledBillsCard } from "@/components/admin/RecentSettledBillsCard";
import { VoidAuditLogCard } from "@/components/admin/VoidAuditLogCard";
import { AllOrdersCard } from "@/components/admin/AllOrdersCard";
import { UdhariLedgerCard } from "@/components/admin/UdhariLedgerCard";
import { RestaurantSettingsCard } from "@/components/admin/RestaurantSettingsCard";
import { CollectionPeriodFilter, CollectionPeriod } from "@/components/admin/CollectionPeriodFilter";
import { getSalesReportDirect } from "@/lib/supabase/reports";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";

export default function AdminReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<CollectionPeriod>("day");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [isExporting, setIsExporting] = useState(false);

  const loadData = useCallback(async (selectedPeriod: CollectionPeriod, dateVal?: string) => {
    setLoading(true);
    try {
      const d = await getSalesReportDirect(selectedPeriod, dateVal);
      setData(d);
    } catch (e) {
      console.error("Failed to load sales report:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(period, selectedDate);
  }, [period, selectedDate, loadData]);

  useSupabaseRealtime(["Bill", "Order", "Payment"], () => {
    loadData(period, selectedDate);
  });

  const handleSelectDate = (dateVal: string) => {
    setSelectedDate(dateVal);
    setPeriod(dateVal ? "custom" : "day");
  };

  const handleSelectPeriod = (newPeriod: CollectionPeriod) => {
    setPeriod(newPeriod);
    setSelectedDate("");
  };

  const handleExportCsv = () => {
    setIsExporting(true);
    const url = selectedDate
      ? `/api/reports/export-csv?date=${selectedDate}`
      : `/api/reports/export-csv?period=${period}`;
    window.location.href = url;
    setTimeout(() => setIsExporting(false), 2000);
  };

  const periodLabelMap: Record<CollectionPeriod, string> = {
    day: "Today's Collection",
    week: "This Week's Collection",
    month: "This Month's Collection",
    all: "All-Time Historical Collection",
    custom: selectedDate ? `Date: ${selectedDate}` : "Custom Date",
  };

  return (
    <div className="space-y-6 pb-12 select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Executive Dashboard</h1>
          <p className="text-xs text-slate-500 font-medium">{periodLabelMap[period]} • Live from Supabase</p>
        </div>
        <CollectionPeriodFilter
          selectedPeriod={period}
          onSelectPeriod={handleSelectPeriod}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          onExportCsv={handleExportCsv}
          isExporting={isExporting}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-bold uppercase">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Sales Total</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
            {loading ? "..." : formatCurrency(data?.kpis?.totalSales || 0)}
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-bold uppercase">
            <Receipt className="w-4 h-4 text-blue-600" />
            <span>Bills Settled</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
            {loading ? "..." : data?.kpis?.totalBills || 0}
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-bold uppercase">
            <CreditCard className="w-4 h-4 text-amber-600" />
            <span>Average Ticket</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
            {loading ? "..." : formatCurrency(data?.kpis?.averageBill || 0)}
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-bold uppercase">
            <CalendarCheck className="w-4 h-4 text-purple-600" />
            <span>Pending Udhari</span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-700 font-mono">
            {loading ? "..." : formatCurrency(data?.kpis?.totalUdhari || 0)}
          </div>
        </div>
      </div>

      <RestaurantSettingsCard />

      <UdhariLedgerCard
        records={data?.udhariRecords || []}
        totalUdhari={data?.totalUdhari || 0}
        onRefresh={() => loadData(period, selectedDate)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopSellingDishesCard dishes={data?.topDishes || []} />
        <RecentSettledBillsCard bills={data?.recentBills || []} />
      </div>

      <AllOrdersCard orders={data?.recentOrders || []} />
      <VoidAuditLogCard voids={data?.voidLogs || []} />
    </div>
  );
}
