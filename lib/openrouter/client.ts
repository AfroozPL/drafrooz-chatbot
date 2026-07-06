import OpenAI from "openai";

let client: OpenAI | null = null;

export function getOpenRouter(): OpenAI {
  if (client) return client;

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing OPENROUTER_API_KEY. Add it to .env.local — get one at openrouter.ai/keys."
    );
  }

  client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
    defaultHeaders: {
      "X-Title": "AI Chatbot",
    },
  });
  return client;
}

/** Main chat model. Override via OPENROUTER_CHAT_MODEL env var. */
export const CHAT_MODEL =
  process.env.OPENROUTER_CHAT_MODEL || "google/gemini-flash-2.0";

/** Cheap model for background memory fact extraction. */
export const MEMORY_MODEL =
  process.env.OPENROUTER_MEMORY_MODEL || "google/gemini-flash-2.0";
