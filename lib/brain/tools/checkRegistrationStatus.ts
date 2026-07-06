import { getSupabase } from "@/lib/supabase/server";

export interface CheckRegistrationStatusInput {
  email?: string;
  reference_code?: string;
}

export async function checkRegistrationStatus(
  input: CheckRegistrationStatusInput
): Promise<string> {
  if (!input.email && !input.reference_code) {
    return "Could not look up registration status: an email or reference code is required.";
  }

  const supabase = getSupabase();
  let query = supabase.from("registrations").select("status, program, reference_code, email");

  query = input.reference_code
    ? query.eq("reference_code", input.reference_code)
    : query.eq("email", input.email as string);

  const { data, error } = await query.maybeSingle();

  if (error) {
    console.error("checkRegistrationStatus query failed", error);
    return "Something went wrong looking up the registration — please try again later.";
  }

  if (!data) {
    return "No registration was found matching that email or reference code.";
  }

  return `Registration found: program "${data.program ?? "unspecified"}", reference code ${data.reference_code}, status: ${data.status}.`;
}
