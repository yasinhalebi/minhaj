import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminRole = "manager" | "editor";

export type AdminContext = {
  userId: string;
  email: string | null;
  role: AdminRole;
};

export async function getAdminContext(): Promise<AdminContext | null> {
  const authClient = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();
  if (!authClient || !adminClient) return null;

  const { data: { user }, error: userError } = await authClient.auth.getUser();
  if (userError || !user) return null;

  const { data: membership, error } = await adminClient
    .from("admins")
    .select("admin_role, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !membership?.is_active) return null;
  if (membership.admin_role !== "manager" && membership.admin_role !== "editor") return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    role: membership.admin_role,
  };
}

export async function requireAdmin(): Promise<AdminContext> {
  const admin = await getAdminContext();
  if (!admin) redirect("/admin/login?error=access");
  return admin;
}

export async function requireManager(): Promise<AdminContext> {
  const admin = await requireAdmin();
  if (admin.role !== "manager") redirect("/admin?error=manager");
  return admin;
}
