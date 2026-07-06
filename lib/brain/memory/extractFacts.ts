import { getOpenRouter, MEMORY_MODEL } from "@/lib/openrouter/client";
import { upsertUserFacts, type UserFact } from "@/lib/brain/memory/longTerm";

const SYSTEM_PROMPT = `You extract durable facts worth remembering about a user across future
conversations (e.g. their name, role, goals, preferences, or stated constraints).
Do NOT record one-off questions, small talk, or anything already in the known-facts list
unless it changed. If nothing new and durable was shared, return an empty facts array.
fact_key should be a short snake_case label (e.g. "name", "preferred_program", "timezone").
fact_value is a short human-readable string.
Return ONLY valid JSON in exactly this shape: {"facts": [{"fact_key": "...", "fact_value": "..."}]}`;

/**
 * Runs after a turn completes (via Next's after()), so it never blocks the
 * response. Deliberately a separate, model-invisible step rather than a 3rd
 * tool — the spec calls for exactly two function-calling tools.
 *
 * Uses response_format:"json_object" (OpenAI-compatible, supported by
 * google/gemini-2.5-flash on OpenRouter) so the reply is always valid JSON.
 */
export async function extractAndStoreFacts(
  userKey: string,
  existingFacts: UserFact[],
  userMessage: string,
  assistantMessage: string
): Promise<void> {
  try {
    const client = getOpenRouter();
    const knownFacts = existingFacts.length
      ? existingFacts.map((f) => `- ${f.fact_key}: ${f.fact_value}`).join("\n")
      : "(none yet)";

    const response = await client.chat.completions.create({
      model: MEMORY_MODEL,
      max_tokens: 512,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Known facts so far:\n${knownFacts}\n\nLatest exchange:\nUser: ${userMessage}\nAssistant: ${assistantMessage}`,
        },
      ],
    });

    const text = response.choices[0].message.content ?? "{}";
    const parsed = JSON.parse(text) as { facts?: UserFact[] };
    if (parsed.facts?.length) {
      await upsertUserFacts(userKey, parsed.facts);
    }
  } catch (err) {
    // Best-effort: never let memory extraction failures surface to the user.
    console.error("extractAndStoreFacts failed", err);
  }
}
