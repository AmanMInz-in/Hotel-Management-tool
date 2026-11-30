"use client";

import { useState, useEffect } from "react";
import { getRestaurantConfig, DEFAULT_CONFIG, RestaurantConfigData } from "@/lib/supabase/config";
import { useSupabaseRealtime } from "@/hooks/useSupabaseRealtime";

export type RestaurantConfig = RestaurantConfigData;

export function useRestaurantConfig() {
  const [config, setConfig] = useState<RestaurantConfig>(DEFAULT_CONFIG);

  const fetchConfig = () => {
    getRestaurantConfig().then(setConfig).catch(console.error);
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  useSupabaseRealtime(["RestaurantConfig"], () => {
    fetchConfig();
  });

  return config;
}
