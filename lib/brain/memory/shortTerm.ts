import { getSupabase } from "@/lib/supabase/server";

export interface StoredMessage {
  role: "user" | "assistant";
  content: string;
  tool_calls?: unknown;
}

const SHORT_TERM_WINDOW = 20;

/** Last N messages for a conversation, oldest first — the model's short-term context. */
export async function loadRecentMessages(
  conversationId: string,
  limit = SHORT_TERM_WINDOW
): Promise<StoredMessage[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("messages")
    .select("role, content, tool_calls")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return ((data ?? []) as StoredMessage[]).reverse();
}

export async function saveMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  toolCalls?: unknown
): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    role,
    content,
    tool_calls: toolCalls ?? null,
  });
  if (error) throw error;
}
