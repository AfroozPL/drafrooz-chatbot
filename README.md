# AI Chatbot — Centralized Brain, Telegram Bot, Web Chat & Embeddable Widget

A single backend "brain" (RAG + short/long-term memory + function calling)
exposed through three surfaces: a Telegram bot, a full web chat page, and an
embeddable `<script>` widget for any website.

**Start here → [docs/SETUP.md](docs/SETUP.md)** for the step-by-step setup
(Supabase project + migrations, Anthropic/OpenAI keys, Telegram bot
registration, local dev, and Vercel deployment).

For how it's built and why → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Stack

- **Next.js (App Router, TypeScript)**, deployed to Vercel.
- **Supabase + pgvector** for the RAG corpus, conversations, memory, leads,
  and registrations.
- **Google Gemini `gemini-embedding-001`** (free tier) for embeddings
  (Anthropic/OpenRouter have no embeddings API).
- **Anthropic Claude (`claude-opus-4-8`)** via `@anthropic-ai/sdk` for the
  brain's reasoning and tool use.

## Quick reference

| Surface | Entry point |
| --- | --- |
| Telegram bot | `app/api/telegram/webhook/route.ts` |
| Full web chat page | `/chat` (`app/chat/page.tsx`) |
| Embeddable widget | `public/widget.js` (built from `widget/src/widget.ts`); demo at `/widget-demo.html` |
| Centralized brain | `lib/brain/respond.ts` |

```bash
npm install
cp .env.example .env.local   # then fill in real keys — see docs/SETUP.md
npm run ingest                # populate the RAG corpus from ./knowledge
npm run dev
```
