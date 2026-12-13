import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createSupabaseClient } from "@/lib/supabase/server";

export const getCrmSession = cache(async () => {
  const supabase = await createSupabaseClient();
  if (!supabase) return { state: "setup" } as const;

  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError?.name === "AuthRetryableFetchError") return { state: "unavailable" } as const;
  const userId = auth?.claims.sub;
  if (!userId || authError) return { state: "signed-out" } as const;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name, role, is_active")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Could not read the CRM profile", error.code);
    return { state: "unavailable" } as const;
  }

  if (!profile?.is_active) return { state: "denied" } as const;
  return { state: "active", profile, supabase } as const;
});

export async function requireCrmSession() {
  const session = await getCrmSession();
  if (session.state !== "active") redirect("/login");
  return session;
}

export async function requireCrmAdmin() {
  const session = await requireCrmSession();
  if (session.profile.role !== "admin") notFound();
  return session;
}
