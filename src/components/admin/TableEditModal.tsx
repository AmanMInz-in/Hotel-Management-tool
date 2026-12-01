"use client";

import React, { useState, useEffect } from "react";
import { Pencil, X } from "lucide-react";
import { RestaurantTableDTO, SectionDTO } from "@/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface TableEditModalProps {
  table: RestaurantTableDTO | null;
  sections: SectionDTO[];
  onClose: () => void;
  onSave: (tableId: string, data: { tableNumber: string; sectionId: string; capacity: number }) => Promise<void>;
}

export const TableEditModal: React.FC<TableEditModalProps> = ({
  table,
  sections,
  onClose,
  onSave,
}) => {
  const [tableNumber, setTableNumber] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (table) {
      setTableNumber(table.tableNumber);
      setSectionId(table.sectionId || sections[0]?.id || "");
      setCapacity(String(table.capacity || 4));
    }
  }, [table, sections]);

  if (!table) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber.trim() || !sectionId) return;
    setSaving(true);
    try {
      await onSave(table.id, {
        tableNumber: tableNumber.trim().toUpperCase(),
        sectionId,
        capacity: parseInt(capacity, 10) || 4,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-900 flex items-center">
            <Pencil className="w-4 h-4 mr-2 text-amber-500" />
            Edit Table {table.tableNumber}
          </h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            label="Table Number"
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            required
          />
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Section</label>
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900"
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Capacity</label>
            <select
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900"
            >
              <option value="2">2 Seater</option>
              <option value="4">4 Seater</option>
              <option value="6">6 Seater</option>
              <option value="8">8 Seater</option>
            </select>
          </div>
          <Button type="submit" variant="primary" isLoading={saving} className="w-full font-bold">
            Save Changes
          </Button>
        </form>
      </div>
    </div>
  );
};
