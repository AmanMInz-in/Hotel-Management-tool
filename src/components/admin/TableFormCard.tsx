"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { SectionDTO } from "@/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface TableFormCardProps {
  sections: SectionDTO[];
  error: string;
  onCreate: (data: { tableNumber: string; sectionId: string; capacity: number }) => Promise<void>;
}

export const TableFormCard: React.FC<TableFormCardProps> = ({
  sections,
  error,
  onCreate,
}) => {
  const [tableNumber, setTableNumber] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [loading, setLoading] = useState(false);

  const effectiveSectionId = sectionId || sections[0]?.id || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber.trim() || !effectiveSectionId) return;
    setLoading(true);
    try {
      await onCreate({
        tableNumber: tableNumber.trim().toUpperCase(),
        sectionId: effectiveSectionId,
        capacity: parseInt(capacity, 10) || 4,
      });
      setTableNumber("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 bg-white border border-slate-200 rounded-2xl h-fit space-y-4 shadow-sm">
      <h3 className="text-sm font-bold text-slate-900 flex items-center">
        <Plus className="w-4 h-4 mr-2 text-amber-500" strokeWidth={1.75} />
        Add Floor Table
      </h3>

      {error && (
        <p className="text-xs text-rose-600 font-bold bg-rose-50 p-2.5 rounded-xl border border-rose-200">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <Input
          label="Table Number"
          placeholder="e.g. T7, R3"
          value={tableNumber}
          onChange={(e) => setTableNumber(e.target.value)}
          required
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
            Section
          </label>
          <select
            value={effectiveSectionId}
            onChange={(e) => setSectionId(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-amber-500 min-h-[48px]"
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
            Capacity
          </label>
          <select
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-amber-500 min-h-[48px]"
          >
            <option value="2">2 Seater</option>
            <option value="4">4 Seater</option>
            <option value="6">6 Seater</option>
            <option value="8">8 Seater</option>
          </select>
        </div>

        <Button type="submit" variant="primary" isLoading={loading} className="w-full font-bold">
          Add Table
        </Button>
      </form>
    </div>
  );
};
