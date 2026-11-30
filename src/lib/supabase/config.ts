import { supabase } from "./client";

export interface RestaurantConfigData {
  id?: string;
  name: string;
  tagline: string;
  upiId: string;
  upiName: string;
  gstin: string;
  phone: string;
  address: string;
}

export const DEFAULT_CONFIG: RestaurantConfigData = {
  id: "default",
  name: "Fast N Fresh Cafe",
  tagline: "Fresh Food & Beverages",
  upiId: "fastnfresh.merchant@okaxis",
  upiName: "Fast N Fresh Cafe",
  gstin: "07AAAAA0000A1Z5",
  phone: "9876543210",
  address: "Main Market, Food Street",
};

export async function getRestaurantConfig(): Promise<RestaurantConfigData> {
  const { data, error } = await supabase
    .from("RestaurantConfig")
    .select("*")
    .limit(1)
    .single();

  if (error || !data) {
    return DEFAULT_CONFIG;
  }

  return {
    id: data.id || "default",
    name: data.name || DEFAULT_CONFIG.name,
    tagline: data.tagline || DEFAULT_CONFIG.tagline,
    upiId: data.upiId || DEFAULT_CONFIG.upiId,
    upiName: data.upiName || DEFAULT_CONFIG.upiName,
    gstin: data.gstin || DEFAULT_CONFIG.gstin,
    phone: data.phone || DEFAULT_CONFIG.phone,
    address: data.address || DEFAULT_CONFIG.address,
  };
}

export async function updateRestaurantConfig(
  updates: Partial<RestaurantConfigData>
): Promise<RestaurantConfigData> {
  const existing = await getRestaurantConfig();
  const payload = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("RestaurantConfig")
    .upsert({ id: "default", ...payload })
    .select()
    .single();

  if (error) {
    throw new Error(error.message || "Failed to update configuration");
  }

  return data;
}
