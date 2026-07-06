import { after } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import { respond } from "@/lib/brain/respond";
import { extractAndStoreFacts } from "@/lib/brain/memory/extractFacts";
import { sendTelegramMessage } from "@/lib/telegram/sendMessage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface TelegramUpdate {
  update_id: number;
  message?: {
    chat: { id: number };
    text?: string;
  };
}

/** Returns false if this update_id was already processed (Telegram retried). */
async function tryMarkProcessed(updateId: number): Promise<boolean> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from("telegram_processed_updates")
    .insert({ update_id: updateId });

  if (error) {
    if (error.code === "23505") return false; // unique violation = duplicate delivery
    throw error;
  }
  return true;
}

/**
 * Telegram expects an ack within ~5s or it treats delivery as failed and
 * retries — but RAG + the Claude tool loop routinely take far longer than
 * that. So: ack immediately, then do the real work (including the eventual
 * sendMessage reply) inside after(), and dedupe on update_id since Telegram
 * will retry the webhook regardless of how fast we ack.
 */
export async function POST(request: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const provided = request.headers.get("x-telegram-bot-api-secret-token");
    if (provided !== expectedSecret) {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  let update: TelegramUpdate;
  try {
    update = await request.json();
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  after(async () => {
    try {
      const isNewUpdate = await tryMarkProcessed(update.update_id);
      if (!isNewUpdate) return;

      const chatId = update.message?.chat.id;
      const text = update.message?.text;
      if (!chatId || !text) return;

      const result = await respond({
        channel: "telegram",
        externalUserId: String(chatId),
        message: text,
      });

      await sendTelegramMessage(chatId, result.reply);
      await extractAndStoreFacts(result.userKey, result.factsBeforeTurn, text, result.reply);
    } catch (err) {
      console.error("Telegram webhook background processing failed", err);
    }
  });

  return new Response("OK", { status: 200 });
}
