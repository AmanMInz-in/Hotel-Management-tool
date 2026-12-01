"use client";

import React, { useState, useEffect } from "react";
import { Users, LayoutGrid, Trash2, Pencil } from "lucide-react";
import { SectionDTO, RestaurantTableDTO } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { TableFormCard } from "@/components/admin/TableFormCard";
import { TableEditModal } from "@/components/admin/TableEditModal";
import {
  getTablesWithSections,
  createRestaurantTable,
  updateRestaurantTable,
  deleteRestaurantTable,
} from "@/lib/supabase/tables";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";

export default function AdminTablesPage() {
  const [sections, setSections] = useState<SectionDTO[]>([]);
  const [tables, setTables] = useState<RestaurantTableDTO[]>([]);
  const [editingTable, setEditingTable] = useState<RestaurantTableDTO | null>(null);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      const data = await getTablesWithSections();
      setSections(data.sections);
      setTables(data.tables);
    } catch {
      setError("Failed to load tables");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useSupabaseRealtime(["RestaurantTable", "Section"], () => {
    loadData();
  });

  const handleCreateTable = async (payload: {
    tableNumber: string;
    sectionId: string;
    capacity: number;
  }) => {
    setError("");
    try {
      await createRestaurantTable(payload);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error creating table");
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

  const handleSaveEdit = async (
    tableId: string,
    payload: { tableNumber: string; sectionId: string; capacity: number }
  ) => {
    setError("");
    await updateRestaurantTable(tableId, payload);
    loadData();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <TableFormCard sections={sections} error={error} onCreate={handleCreateTable} />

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
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setEditingTable(table)}
                    title="Edit Table"
                    className="p-1 text-slate-400 hover:text-amber-600 rounded-lg transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
                  >
                    <Pencil className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <button
                    onClick={() => handleDeleteTable(table)}
                    title="Delete Table"
                    className="p-1 text-slate-400 hover:text-rose-600 rounded-lg transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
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

      <TableEditModal
        table={editingTable}
        sections={sections}
        onClose={() => setEditingTable(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
