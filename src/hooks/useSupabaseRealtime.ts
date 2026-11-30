"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase/client";

export function useSupabaseRealtime(
  tables: string[],
  onUpdate: (payload?: any) => void
) {
  useEffect(() => {
    const channelName = `realtime-channel-${tables.join("-")}-${Math.random().toString(36).substring(7)}`;
    const channel = supabase.channel(channelName);

    tables.forEach((table) => {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: table,
        },
        (payload) => {
          onUpdate(payload);
        }
      );
    });

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tables, onUpdate]);
}
