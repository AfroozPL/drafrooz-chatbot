import { respond } from "@/lib/brain/respond";
import { extractAndStoreFacts } from "@/lib/brain/memory/extractFacts";
import { CORS_HEADERS, corsOptionsResponse } from "@/lib/cors";
import { after } from "next/server";
import type { Channel } from "@/lib/brain/identity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface ChatRequestBody {
  channel: Channel;
  externalUserId: string;
  message: string;
}

function isValidChannel(value: unknown): value is Channel {
  return value === "web" || value === "widget";
}

export async function OPTIONS() {
  return corsOptionsResponse();
}

/**
 * Shared HTTP entrypoint for the full /chat page and the widget iframe.
 * Telegram has its own route (app/api/telegram/webhook) since it needs a
 * different reply mechanism (sendMessage) and an immediate ack.
 *
 * The brain itself doesn't stream token-by-token (the manual tool-use loop
 * needs complete responses to inspect stop_reason); once the final answer is
 * ready, it's chunked over SSE here purely for a progressive-rendering UX.
 */
export async function POST(request: Request) {
  let body: ChatRequestBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400, headers: CORS_HEADERS });
  }

  if (!isValidChannel(body.channel) || !body.externalUserId || !body.message?.trim()) {
    return Response.json(
      { error: "channel ('web'|'widget'), externalUserId, and message are required" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const result = await respond({
    channel: body.channel,
    externalUserId: body.externalUserId,
    message: body.message,
  });

  after(() =>
    extractAndStoreFacts(result.userKey, result.factsBeforeTurn, body.message, result.reply)
  );

  const encoder = new TextEncoder();
  const words = result.reply.split(/(\s+)/);

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: object) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));

      for (const word of words) {
        send({ type: "chunk", text: word });
        // Small delay for a progressive-rendering effect; not real token streaming.
        await new Promise((r) => setTimeout(r, 15));
      }

      send({ type: "done", conversationId: result.conversationId, toolCalls: result.toolCalls });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
