"use client";

import React, { useState, useEffect } from "react";
import { Plus, Utensils, Trash2 } from "lucide-react";
import { MenuItemDTO, CategoryDTO } from "@/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatCurrency } from "@/lib/utils";
import {
  getMenuCategories,
  getAllMenuItems,
  createMenuItem,
  toggleItemAvailability,
  deleteMenuItem,
} from "@/lib/supabase/menu";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";

export default function AdminMenuPage() {
  const [items, setItems] = useState<MenuItemDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isVeg, setIsVeg] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      const [iList, cList] = await Promise.all([
        getAllMenuItems(),
        getMenuCategories(),
      ]);
      setItems(iList);
      setCategories(cList);
      if (cList.length > 0 && !categoryId) setCategoryId(cList[0].id);
    } catch {
      setError("Failed to load menu data");
    }
  };

  useEffect(() => { loadData(); }, []);

  useSupabaseRealtime(["MenuItem", "Category"], () => {
    loadData();
  });

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !categoryId) return;
    setLoading(true);
    setError("");
    try {
      await createMenuItem({
        name,
        price: parseFloat(price),
        categoryId,
        isVeg,
      });
      setName("");
      setPrice("");
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error creating item");
    } finally {
      setLoading(false);
    }
  };

  const handleToggle86 = async (itemId: string, currentStatus: boolean) => {
    await toggleItemAvailability(itemId, !currentStatus);
    loadData();
  };

  const handleDeleteItem = async (itemId: string, itemName: string) => {
    if (!confirm(`Delete ${itemName}?`)) return;
    await deleteMenuItem(itemId);
    loadData();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="p-5 bg-white border border-slate-200 rounded-2xl h-fit space-y-4 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 flex items-center">
          <Plus className="w-4 h-4 mr-2 text-amber-500" strokeWidth={1.75} />
          Add Menu Item
        </h3>
        {error && <p className="text-xs text-rose-600 font-bold bg-rose-50 p-2.5 rounded-xl border border-rose-200">{error}</p>}
        <form onSubmit={handleCreateItem} className="space-y-3">
          <Input label="Dish Name" placeholder="e.g. Garlic Naan" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Price (₹ INR)" type="number" placeholder="e.g. 250" value={price} onChange={(e) => setPrice(e.target.value)} required />
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">Category</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-amber-500 min-h-[48px]">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2 pt-1">
            <input type="checkbox" id="isVeg" checked={isVeg} onChange={(e) => setIsVeg(e.target.checked)} className="w-4 h-4 accent-amber-500 rounded" />
            <label htmlFor="isVeg" className="text-sm font-semibold text-slate-700">Vegetarian Item</label>
          </div>
          <Button type="submit" variant="primary" isLoading={loading} className="w-full font-bold">Save Item</Button>
        </form>
      </div>

      <div className="lg:col-span-2 p-5 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-sm">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center">
            <Utensils className="w-4 h-4 mr-2 text-amber-500" strokeWidth={1.75} />
            Item Inventory &amp; 86&apos;d Controls ({items.length})
          </h3>
          <span className="text-xs text-slate-500">Live POS sync</span>
        </div>
        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {items.map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className={`w-2 h-2 rounded-full ${item.isVeg ? "bg-emerald-500" : "bg-rose-500"}`} />
                  <span className="font-bold text-slate-800">{item.name}</span>
                </div>
                <span className="text-xs text-slate-500 block mt-0.5 font-mono tabular-nums">{formatCurrency(item.price)}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => handleToggle86(item.id, item.isAvailable)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors min-h-[38px] ${
                    item.isAvailable
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                      : "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                  }`}
                >
                  {item.isAvailable ? "In Stock" : "86'd"}
                </button>
                <button onClick={() => handleDeleteItem(item.id, item.name)} title="Delete Item" className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center">
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
