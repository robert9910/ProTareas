import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";

export type Role = "student" | "advisor";

export type Viewer = {
  id: string;
  email: string;
  role: Role | null;
  isAdmin: boolean;
  /** Nombre real si el usuario lo registró (user_metadata.full_name). */
  fullName: string | null;
  firstName: string | null;
};

// Una sola lectura de sesión + rol por request: `cache` deduplica entre
// el layout y la página (antes cada página repetía estas dos consultas).
export const getViewer = cache(async (): Promise<Viewer> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  // public.users no tiene columna de nombre; el nombre vive en los
  // metadatos de Supabase Auth (registro o Configuración).
  const raw = user.user_metadata?.full_name;
  const fullName = typeof raw === "string" && raw.trim() ? raw.trim() : null;

  return {
    id: user.id,
    email: user.email ?? "",
    role: profile?.role === "student" || profile?.role === "advisor" ? profile.role : null,
    isAdmin: isAdminEmail(user.email),
    fullName,
    firstName: fullName ? fullName.split(/\s+/)[0] : null,
  };
});
