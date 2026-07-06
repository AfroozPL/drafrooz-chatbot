import { getSupabase } from "@/lib/supabase/server";
import type { Channel } from "@/lib/brain/identity";

export interface CaptureLeadInput {
  name?: string;
  email?: string;
  phone?: string;
  notes?: string;
}

export async function captureLead(
  input: CaptureLeadInput,
  userKey: string,
  channel: Channel
): Promise<string> {
  if (!input.name && !input.email) {
    return "Could not save the lead: at least a name or email is required.";
  }

  const supabase = getSupabase();
  const { error } = await supabase.from("leads").insert({
    user_key: userKey,
    name: input.name ?? null,
    email: input.email ?? null,
    phone: input.phone ?? null,
    notes: input.notes ?? null,
    source_channel: channel,
  });

  if (error) {
    console.error("captureLead insert failed", error);
    return "Something went wrong saving the lead — please try again later.";
  }

  return "Lead saved successfully. Thank the user and let them know someone will follow up.";
}
