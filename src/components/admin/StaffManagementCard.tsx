"use client";

import React, { useState } from "react";
import { Users, UserPlus, Trash2, ShieldCheck } from "lucide-react";
import { createStaffAccount, deleteStaffAccount } from "@/lib/supabase/staff";

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "WAITER" | "KITCHEN";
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
  const [role, setRole] = useState<"WAITER" | "KITCHEN">("WAITER");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      await createStaffAccount({ name, email: loginId, password, role });
      setName("");
      setLoginId("");
      setPassword("");
      setShowAddForm(false);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create staff member");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStaff = async (id: string, staffName: string) => {
    if (!window.confirm(`Permanently delete credentials for "${staffName}"?`)) return;
    setDeletingId(id);
    try {
      await deleteStaffAccount(id);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Error deleting staff member");
    } finally {
      setDeletingId(null);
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
            <h3 className="text-sm font-bold text-slate-800">Staff Credentials &amp; Logins</h3>
            <p className="text-[11px] text-slate-500">Manage custom Login IDs &amp; Passwords</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center justify-center space-x-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xs transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" strokeWidth={2} />
          <span>{showAddForm ? "Cancel" : "Add New Staff"}</span>
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleCreateStaff} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Create New Login Credentials</h4>
          {errorMsg && <p className="text-xs text-rose-600 font-bold">{errorMsg}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Staff Full Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahul Sharma" required className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Role / Department</label>
              <select value={role} onChange={(e) => setRole(e.target.value as any)} className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 font-bold">
                <option value="WAITER">Waiter / Captain (POS Floor)</option>
                <option value="KITCHEN">Kitchen / Chef (KDS Queue)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Custom Login ID</label>
              <input type="text" value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder="e.g. rahul, chef1" required className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Password</label>
              <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Set password" required className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-lg hover:bg-slate-800 disabled:opacity-50">
            {loading ? "Saving..." : "Save Credentials"}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {staff.map((u) => {
          const isOwner = u.email === "fastnfresh";
          return (
            <div key={u.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-bold text-slate-900">{u.name}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider ${
                    u.role === "ADMIN" ? "bg-purple-100 text-purple-700" : u.role === "KITCHEN" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                  }`}>{u.role}</span>
                  {isOwner && (
                    <span className="inline-flex items-center text-[9px] px-1.5 py-0.5 rounded font-black bg-emerald-100 text-emerald-800">
                      <ShieldCheck className="w-2.5 h-2.5 mr-0.5" /> Owner
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-slate-600">ID: <span className="font-bold text-slate-900">{u.email}</span></div>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${u.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                  {u.isActive ? "Active" : "Inactive"}
                </span>
                {!isOwner && (
                  <button onClick={() => handleDeleteStaff(u.id, u.name)} disabled={deletingId === u.id} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Delete Credentials">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
