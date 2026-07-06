import { getSupabase } from "@/lib/supabase/server";

export type Channel = "telegram" | "web" | "widget";

export interface Conversation {
  id: string;
  channel: Channel;
  external_user_id: string;
  user_key: string;
  created_at: string;
}

export function makeUserKey(channel: Channel, externalUserId: string): string {
  return `${channel}:${externalUserId}`;
}

/**
 * Every stable identity (a Telegram user, or a browser-persisted UUID for
 * web/widget) maps to exactly one ongoing conversation. This mirrors how a
 * Telegram chat naturally behaves and avoids building session/thread
 * management this project doesn't need.
 */
export async function getOrCreateConversation(
  channel: Channel,
  externalUserId: string
): Promise<Conversation> {
  const supabase = getSupabase();
  const userKey = makeUserKey(channel, externalUserId);

  // Upsert on the unique user_key — avoids a select-then-insert race when the
  // same user's first two messages arrive close together.
  const { data, error } = await supabase
    .from("conversations")
    .upsert(
      { channel, external_user_id: externalUserId, user_key: userKey },
      { onConflict: "user_key" }
    )
    .select("*")
    .single();

  if (error) throw error;
  return data as Conversation;
}
