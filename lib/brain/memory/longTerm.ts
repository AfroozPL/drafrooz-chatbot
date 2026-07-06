import { getSupabase } from "@/lib/supabase/server";

export interface UserFact {
  fact_key: string;
  fact_value: string;
}

/** All durable facts known about this user, across every past conversation. */
export async function loadUserMemory(userKey: string): Promise<UserFact[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("user_memory")
    .select("fact_key, fact_value")
    .eq("user_key", userKey)
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as UserFact[];
}

/** Upserts a batch of facts for a user, keyed on (user_key, fact_key). */
export async function upsertUserFacts(userKey: string, facts: UserFact[]): Promise<void> {
  if (facts.length === 0) return;
  const supabase = getSupabase();
  const rows = facts.map((f) => ({
    user_key: userKey,
    fact_key: f.fact_key,
    fact_value: f.fact_value,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from("user_memory")
    .upsert(rows, { onConflict: "user_key,fact_key" });

  if (error) throw error;
}
