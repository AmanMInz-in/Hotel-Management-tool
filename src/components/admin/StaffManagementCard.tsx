"use client";

import React, { useState } from "react";
import { Users, UserPlus, KeyRound, Shield, Check, X, Lock } from "lucide-react";

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "WAITER" | "KITCHEN";
  pin?: string | null;
  isActive: boolean;
  createdAt: string;
}

interface StaffManagementCardProps {
  staff: StaffUser[];
  onRefresh: () => void;
}

export const StaffManagementCard: React.FC<StaffManagementCardProps> = ({
  staff,
  onRefresh,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [role, setRole] = useState<"WAITER" | "KITCHEN">("WAITER");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, loginId, role, password, pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create staff member");

      setName("");
      setLoginId("");
      setPassword("");
      setPin("");
      setShowAddForm(false);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create staff member");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      await fetch(`/api/admin/staff/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
            <Users className="w-4 h-4" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-sm font-black text-slate-900">Staff Credentials & Logins</h2>
            <p className="text-xs text-slate-500">
              Manage custom Login IDs &amp; Passwords for Waiters &amp; Kitchen staff
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow-xs flex items-center space-x-1.5 transition-all self-start sm:self-auto"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{showAddForm ? "Cancel" : "Add New Staff"}</span>
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleCreateStaff} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 animate-in fade-in">
          <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">New Staff Member</h3>
          {errorMsg && <div className="text-xs text-rose-600 font-bold bg-rose-50 p-2 rounded-lg border border-rose-200">{errorMsg}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Full Name *</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ramesh" required className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Role *</label>
              <select value={role} onChange={(e) => setRole(e.target.value as any)} className="w-full bg-white border border-slate-300 text-xs font-bold px-3 py-2 rounded-lg">
                <option value="WAITER">Waiter (POS Terminal)</option>
                <option value="KITCHEN">Kitchen Staff (KDS Display)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Login ID / Username *</label>
              <input type="text" value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder="e.g. waiter1 or ramesh" required className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Password *</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Secret password" required className="w-full bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Quick Touch PIN (Optional 4 digits)</label>
              <input type="text" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="e.g. 1234" className="w-full sm:w-1/2 bg-white border border-slate-300 text-xs px-3 py-2 rounded-lg font-mono" />
            </div>
          </div>
          <div className="flex justify-end pt-1">
            <button type="submit" disabled={loading} className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm">
              {loading ? "Creating..." : "Save Credentials"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {staff.map((u) => {
          const roleBadgeColor = u.role === "ADMIN" ? "bg-purple-100 text-purple-800 border-purple-200" : u.role === "KITCHEN" ? "bg-amber-100 text-amber-800 border-amber-200" : "bg-blue-100 text-blue-800 border-blue-200";
          return (
            <div key={u.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-black text-slate-900 truncate">{u.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleBadgeColor}`}>
                    {u.role}
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono flex items-center space-x-2">
                  <span>ID: <strong className="text-slate-800">{u.email}</strong></span>
                  {u.pin && <span>• PIN: <strong>{u.pin}</strong></span>}
                </div>
              </div>

              {u.role !== "ADMIN" && (
                <button
                  onClick={() => handleToggleActive(u.id, u.isActive)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all ${
                    u.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100" : "bg-slate-200 text-slate-500 border-slate-300"
                  }`}
                >
                  {u.isActive ? "Active" : "Disabled"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
