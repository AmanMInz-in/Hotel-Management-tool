import { supabase } from "./client";
import { UserDTO } from "@/types";

const AUTH_STORAGE_KEY = "pos_current_user";

export async function loginWithCredentials(
  email: string,
  password: string
): Promise<{ user: UserDTO; redirectUrl: string }> {
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await supabase
    .from("User")
    .select("id, name, email, role, passwordHash, isActive")
    .eq("email", cleanEmail)
    .eq("isActive", true)
    .single();

  if (error || !data) {
    throw new Error("Invalid username or password");
  }

  if (data.passwordHash !== password) {
    throw new Error("Invalid username or password");
  }

  const user: UserDTO = {
    id: data.id,
    name: data.name,
    email: data.email,
    role: data.role as "ADMIN" | "WAITER" | "KITCHEN",
    isActive: Boolean(data.isActive),
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  }

  const redirectUrl =
    {
      ADMIN: "/admin",
      WAITER: "/pos",
      KITCHEN: "/kds",
    }[user.role] || "/pos";

  return { user, redirectUrl };
}

export function getCurrentUser(): UserDTO | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}
