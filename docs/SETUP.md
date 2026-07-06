# Setup Guide

Follow these steps in order. Nothing will run correctly until all four
external services (Supabase, Anthropic, Gemini, Telegram) are wired up.

## 1. Install dependencies

```bash
npm install
```

## 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com), create a free project.
2. In the SQL Editor, run the three migration files **in order**:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_match_documents.sql`
   - `supabase/migrations/0003_seed_demo_data.sql` (mock registrations, for
     trying the `check_registration_status` tool out of the box)
3. Go to **Project Settings → Data API** and copy the **Project URL** →
   `SUPABASE_URL`.
4. Go to **Project Settings → API Keys** and copy the **service_role** key →
   `SUPABASE_SERVICE_ROLE_KEY`. (Not the `anon`/`public` key — the service
   role key is required because every table is accessed server-side, with RLS
   intentionally left off. Never expose this key to the browser.)

## 3. Get an Anthropic API key

Create a key at [platform.claude.com](https://platform.claude.com) →
`ANTHROPIC_API_KEY`. This powers the brain's main conversational model
(`claude-opus-4-8` by default) and the cheap background fact-extraction model
(`claude-haiku-4-5`).

## 4. Get a Gemini API key (embeddings only, free tier)

Anthropic/OpenRouter don't offer an embeddings API, so RAG uses Google's
`gemini-embedding-001` (free tier) for turning text into vectors. Create a key
at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) →
`GEMINI_API_KEY`.

## 5. Fill in your env file

```bash
cp .env.example .env.local
```

Fill in `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, and
`GEMINI_API_KEY`. Leave the Telegram variables for step 7.

## 6. Ingest the sample knowledge base

```bash
npm run ingest
```

This embeds everything in `./knowledge/*.md` and inserts it into the
`documents` table. Re-run it any time you change the knowledge base — it
replaces the corpus rather than appending to it.

## 7. Run locally

```bash
npm run dev
```

- Web chat: open [http://localhost:3000/chat](http://localhost:3000/chat).
  Try asking something covered in `knowledge/` (RAG), sharing your name/email
  ("I'd like to be contacted about the program, I'm Jane, jane@example.com" →
  `capture_lead`), and checking a seeded demo registration ("what's the status
  of REG-1002?" → `check_registration_status`).
- Widget: open
  [http://localhost:3000/widget-demo.html](http://localhost:3000/widget-demo.html)
  — this simulates a third-party page that embedded the widget via
  `<script src="/widget.js">`.

## 8. Deploy to Vercel

```bash
npx vercel
```

Set all the env vars from `.env.local` in the Vercel project settings (Project
→ Settings → Environment Variables), then deploy. Note the deployed URL —
you'll need it for the Telegram webhook.

## 9. Create and connect the Telegram bot

1. Message [@BotFather](https://t.me/BotFather) on Telegram, run `/newbot`,
   and follow the prompts. Copy the token it gives you → `TELEGRAM_BOT_TOKEN`.
2. Pick any random string for `TELEGRAM_WEBHOOK_SECRET` (this is just a shared
   secret Telegram echoes back on every request so the webhook can verify the
   sender). Add both to your Vercel env vars and redeploy.
3. Register the webhook (replace the placeholders):

   ```bash
   curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -d "url=https://<your-app>.vercel.app/api/telegram/webhook" \
     -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```

4. Verify it registered correctly:

   ```bash
   curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getWebhookInfo"
   ```

   `url` should match your deployed webhook, and `last_error_message` should
   be absent. Message your bot on Telegram to test end-to-end.

## Customizing the assistant's persona

The default system prompt (`lib/brain/systemPrompt.ts`) assumes a generic
education-program enrollment assistant, matching the demo knowledge base and
seeded registrations. Override it with the `ASSISTANT_PERSONA` env var, or
edit the file directly, for a different use case.
