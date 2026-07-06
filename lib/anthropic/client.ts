import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

export function getAnthropic(): Anthropic {
  if (client) return client;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing ANTHROPIC_API_KEY. Copy .env.example to .env.local and fill in your Anthropic API key."
    );
  }

  client = new Anthropic({ apiKey });
  return client;
}

/** Main conversational model used by the brain. Override via env for cost tuning. */
export const CHAT_MODEL = process.env.ANTHROPIC_CHAT_MODEL || "claude-opus-4-8";

/** Cheap model used for the background long-term-memory fact extraction step. */
export const MEMORY_MODEL = process.env.ANTHROPIC_MEMORY_MODEL || "claude-haiku-4-5";
