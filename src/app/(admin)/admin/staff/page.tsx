"use client";

import React, { useState, useEffect, useCallback } from "react";
import { StaffManagementCard, StaffUser } from "@/components/admin/StaffManagementCard";
import { getStaffList } from "@/lib/supabase/staff";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStaff = useCallback(async () => {
    try {
      const data = await getStaffList();
      setStaff(data as StaffUser[]);
    } catch (err) {
      console.error("Failed to load staff list:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  useSupabaseRealtime(["User"], () => {
    loadStaff();
  });

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="h-48 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <StaffManagementCard staff={staff} onRefresh={loadStaff} />
      )}
    </div>
  );
}
