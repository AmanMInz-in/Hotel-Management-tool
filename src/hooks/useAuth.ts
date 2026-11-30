"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { UserDTO } from "@/types";
import { getCurrentUser, logoutUser } from "@/lib/supabase/auth";

export function useAuth() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const checkUser = useCallback(() => {
    try {
      const u = getCurrentUser();
      setUser(u);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkUser();
  }, [checkUser]);

  const logout = () => {
    logoutUser();
    setUser(null);
    router.push("/login");
  };

  return { user, loading, logout, refetchUser: checkUser };
}
