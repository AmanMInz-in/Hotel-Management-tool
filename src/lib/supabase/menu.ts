import { supabase } from "./client";
import { CategoryDTO, MenuItemDTO } from "@/types";

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).substring(2, 9);
  return `c${ts}${rnd}`;
}

export async function getMenuCategories(): Promise<CategoryDTO[]> {
  const { data, error } = await supabase
    .from("Category")
    .select("*, items:MenuItem(*)")
    .eq("isActive", true)
    .order("sortOrder", { ascending: true });

  if (error) {
    throw new Error(error.message || "Failed to load menu categories");
  }

  return (data || []).map((cat: any) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    sortOrder: cat.sortOrder,
    isActive: cat.isActive,
    items: (cat.items || []).map((item: any) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: Number(item.price),
      categoryId: item.categoryId,
      isAvailable: Boolean(item.isAvailable),
      isVeg: Boolean(item.isVeg),
      taxRate: Number(item.taxRate || 5.0),
      imageUrl: item.imageUrl,
    })),
  }));
}

export async function getAllMenuItems(): Promise<MenuItemDTO[]> {
  const { data, error } = await supabase
    .from("MenuItem")
    .select("*")
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data || []).map((item: any) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    price: Number(item.price),
    categoryId: item.categoryId,
    isAvailable: Boolean(item.isAvailable),
    isVeg: Boolean(item.isVeg),
    taxRate: Number(item.taxRate || 5.0),
    imageUrl: item.imageUrl,
  }));
}

export async function createMenuItem(data: {
  name: string;
  price: number;
  categoryId: string;
  isVeg: boolean;
}): Promise<void> {
  const { error } = await supabase.from("MenuItem").insert({
    id: generateCuid(),
    name: data.name.trim(),
    price: data.price,
    categoryId: data.categoryId,
    isVeg: data.isVeg,
    isAvailable: true,
    taxRate: 5.0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);
}

export async function toggleItemAvailability(
  itemId: string,
  isAvailable: boolean
): Promise<void> {
  const { error } = await supabase
    .from("MenuItem")
    .update({ isAvailable, updatedAt: new Date().toISOString() })
    .eq("id", itemId);

  if (error) throw new Error(error.message);
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  const { error } = await supabase.from("MenuItem").delete().eq("id", itemId);
  if (error) throw new Error(error.message);
}
