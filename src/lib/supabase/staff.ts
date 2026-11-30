import { supabase } from "./client";

function generateCuid(): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).substring(2, 9);
  return `c${ts}${rnd}`;
}

export async function getStaffList(): Promise<any[]> {
  const { data, error } = await supabase
    .from("User")
    .select("id, name, email, role, isActive, createdAt")
    .order("createdAt", { ascending: true });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createStaffAccount(data: {
  name: string;
  email: string;
  password: string;
  role: "WAITER" | "KITCHEN" | "ADMIN";
}): Promise<void> {
  const cleanEmail = data.email.trim().toLowerCase();

  const { error } = await supabase.from("User").insert({
    id: generateCuid(),
    name: data.name.trim(),
    email: cleanEmail,
    passwordHash: data.password.trim(),
    role: data.role,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (error) throw new Error(error.message || "Failed to create staff account");
}

export async function deleteStaffAccount(userId: string): Promise<void> {
  const { data: user } = await supabase.from("User").select("email").eq("id", userId).single();
  if (user?.email === "fastnfresh") {
    throw new Error("Primary Owner account (fastnfresh) cannot be deleted.");
  }

  // Get fallback admin
  const { data: admin } = await supabase
    .from("User")
    .select("id")
    .eq("email", "fastnfresh")
    .single();

  const fallbackAdminId = admin?.id || "cmx3t5e2800008apg3tpdnw6a";

  // Reassign dependencies to preserve integrity
  await supabase.from("Order").update({ waiterId: fallbackAdminId }).eq("waiterId", userId);
  await supabase.from("Bill").update({ cashierId: fallbackAdminId }).eq("cashierId", userId);
  await supabase.from("OrderItem").update({ voidedById: fallbackAdminId }).eq("voidedById", userId);

  const { error } = await supabase.from("User").delete().eq("id", userId);
  if (error) throw new Error(error.message || "Failed to delete staff member");
}
