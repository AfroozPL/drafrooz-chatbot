import type OpenAI from "openai";
import { getOpenRouter, CHAT_MODEL } from "@/lib/openrouter/client";
import { getOrCreateConversation, type Channel } from "@/lib/brain/identity";
import { loadRecentMessages, saveMessage } from "@/lib/brain/memory/shortTerm";
import { loadUserMemory, type UserFact } from "@/lib/brain/memory/longTerm";
import { retrieveRelevantChunks } from "@/lib/brain/rag/retrieve";
import { buildSystemPrompt } from "@/lib/brain/systemPrompt";
import { TOOLS, dispatchTool } from "@/lib/brain/tools";

export interface RespondInput {
  channel: Channel;
  externalUserId: string;
  message: string;
}

export interface ToolCallLog {
  name: string;
  input: unknown;
  output: string;
}

export interface RespondResult {
  conversationId: string;
  userKey: string;
  reply: string;
  toolCalls: ToolCallLog[];
  /** Facts known about the user before this turn — handed to the post-turn extractor. */
  factsBeforeTurn: UserFact[];
}

const MAX_TOOL_ITERATIONS = 5;

/**
 * The centralized "brain": loads memory + RAG context, runs a tool-use loop
 * via OpenRouter (google/gemini-2.5-flash by default), and persists the
 * conversation. All three surfaces (Telegram, /chat, widget) funnel through
 * this single function.
 *
 * OpenRouter uses the OpenAI API format: tool calls come back as
 * choice.message.tool_calls[], results go back as role:"tool" messages.
 */
export async function respond(input: RespondInput): Promise<RespondResult> {
  const conversation = await getOrCreateConversation(input.channel, input.externalUserId);
  const userKey = conversation.user_key;

  await saveMessage(conversation.id, "user", input.message);

  const [history, facts, ragChunks] = await Promise.all([
    loadRecentMessages(conversation.id),
    loadUserMemory(userKey),
    retrieveRelevantChunks(input.message).catch((err) => {
      console.error("RAG retrieval failed, continuing without context", err);
      return [];
    }),
  ]);

  const systemPrompt = buildSystemPrompt(facts, ragChunks);
  const client = getOpenRouter();

  // System prompt + conversation history (history already includes the user
  // message just saved, since loadRecentMessages reads from DB after insert).
  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({ role: m.role, content: m.content } as OpenAI.ChatCompletionMessageParam)),
  ];

  const toolCalls: ToolCallLog[] = [];
  let finalText = "";

  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    const isLastChance = i === MAX_TOOL_ITERATIONS - 1;

    const response = await client.chat.completions.create({
      model: CHAT_MODEL,
      max_tokens: 2048,
      messages,
      // On the last allowed iteration, omit tools entirely so the model is
      // forced to produce a text answer — more reliable than tool_choice:"none"
      // across different model families available on OpenRouter.
      ...(isLastChance ? {} : { tools: TOOLS, tool_choice: "auto" as const }),
    });

    const choice = response.choices[0];

    // Push the full assistant message (may include tool_calls) back into
    // history so subsequent iterations see the correct context.
    messages.push(choice.message);

    if (choice.finish_reason !== "tool_calls" || !choice.message.tool_calls?.length) {
      finalText = choice.message.content ?? "";
      break;
    }

    // Execute each tool call and append results as individual "tool" messages.
    for (const tc of choice.message.tool_calls) {
      if (tc.type !== "function") continue; // narrows away ChatCompletionMessageCustomToolCall
      const toolInput = JSON.parse(tc.function.arguments) as Record<string, unknown>;
      const output = await dispatchTool(tc.function.name, toolInput, userKey, input.channel);
      toolCalls.push({ name: tc.function.name, input: toolInput, output });
      messages.push({ role: "tool", tool_call_id: tc.id, content: output });
    }
  }

  if (!finalText) {
    finalText = "Sorry, I wasn't able to complete that request just now. Please try again.";
  }

  await saveMessage(
    conversation.id,
    "assistant",
    finalText,
    toolCalls.length ? toolCalls : undefined
  );

  return {
    conversationId: conversation.id,
    userKey,
    reply: finalText,
    toolCalls,
    factsBeforeTurn: facts,
  };
}
