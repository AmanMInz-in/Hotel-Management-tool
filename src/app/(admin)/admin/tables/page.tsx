"use client";

import React, { useState, useEffect } from "react";
import { Plus, Users, LayoutGrid, Trash2 } from "lucide-react";
import { SectionDTO, RestaurantTableDTO } from "@/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import {
  getTablesWithSections,
  createRestaurantTable,
  deleteRestaurantTable,
} from "@/lib/supabase/tables";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";

export default function AdminTablesPage() {
  const [sections, setSections] = useState<SectionDTO[]>([]);
  const [tables, setTables] = useState<RestaurantTableDTO[]>([]);
  const [tableNumber, setTableNumber] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      const data = await getTablesWithSections();
      setSections(data.sections);
      setTables(data.tables);
      if (data.sections.length > 0 && !sectionId) {
        setSectionId(data.sections[0].id);
      }
    } catch {
      setError("Failed to load tables");
    }
  };

  useEffect(() => { loadData(); }, []);

  useSupabaseRealtime(["RestaurantTable", "Section"], () => {
    loadData();
  });

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber || !sectionId) return;
    setLoading(true);
    setError("");
    try {
      await createRestaurantTable({
        tableNumber: tableNumber.trim().toUpperCase(),
        sectionId,
        capacity: parseInt(capacity) || 4,
      });
      setTableNumber("");
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error creating table");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTable = async (table: RestaurantTableDTO) => {
    if (!confirm(`Delete Table ${table.tableNumber}?`)) return;
    setError("");
    try {
      await deleteRestaurantTable(table.id);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error deleting table");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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

        <form onSubmit={handleCreateTable} className="space-y-3">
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
              value={sectionId}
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

      <div className="lg:col-span-2 p-5 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center">
            <LayoutGrid className="w-4 h-4 mr-2 text-amber-500" strokeWidth={1.75} />
            Configured Tables ({tables.length})
          </h3>
          <span className="text-xs text-slate-500">Live floor capacity</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {tables.map((table) => (
            <div
              key={table.id}
              className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between space-y-3 hover:border-slate-400 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-bold text-base text-slate-900 block tabular-nums">
                    Table {table.tableNumber}
                  </span>
                  <span className="text-xs text-slate-500">{table.sectionName}</span>
                </div>
                <button
                  onClick={() => handleDeleteTable(table)}
                  title="Delete Table"
                  className="p-1 text-slate-400 hover:text-rose-600 rounded-lg transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                <div className="flex items-center space-x-1 text-slate-600 tabular-nums">
                  <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{table.capacity}p</span>
                </div>
                <Badge variant={table.status === "AVAILABLE" ? "available" : "occupied"} size="sm">
                  {table.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
