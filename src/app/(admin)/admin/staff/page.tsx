"use client";

import React, { useState, useEffect, useCallback } from "react";
import { StaffManagementCard, StaffUser } from "@/components/admin/StaffManagementCard";

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/staff");
      const data = await res.json();
      if (data.staff) {
        setStaff(data.staff);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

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
