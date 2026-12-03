import type { SupabaseClient } from "@supabase/supabase-js";

// Nombre corto ("Ana T.") de las otras personas con las que compartes una
// solicitud. La tabla public_profiles (0010) solo devuelve a participantes:
// para cualquier otro id simplemente no hay fila y se usa el respaldo.
export async function getDisplayNames(supabase: SupabaseClient, ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map<string, string>();
  const { data } = await supabase.from("public_profiles").select("user_id, display_name").in("user_id", unique);
  return new Map(
    (data ?? [])
      .filter((r) => r.display_name)
      .map((r) => [r.user_id as string, r.display_name as string])
  );
}

/** Último registro por tarea (las entregas vienen ordenadas por versión desc). */
export function latestBy<T extends { task_id: string }>(rows: T[]) {
  const map = new Map<string, T>();
  for (const r of rows) if (!map.has(r.task_id)) map.set(r.task_id, r);
  return map;
}
