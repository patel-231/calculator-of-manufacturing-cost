import { createClient } from "@supabase/supabase-js";
export const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || "http://localhost:54321", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "missing");
export async function rows(table: string, query = "*"): Promise<any[]> {
  const { data, error } = await db.from(table).select(query).order("created_at", { ascending: false });
  if (error) throw error;
  return data as any[];
}
