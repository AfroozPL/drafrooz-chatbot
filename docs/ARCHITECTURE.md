# Architecture

## Overview

```
Telegram ──webhook──▶ /api/telegram/webhook ─┐
Web /chat page  ──────▶ /api/chat ────────────┼──▶ lib/brain/respond.ts ("the brain")
Embeddable widget ────▶ /api/chat ────────────┘         │
                                                          ├─ RAG: embed query → match_documents RPC (pgvector)
                                                          ├─ Short-term memory: last 20 messages (Supabase)
                                                          ├─ Long-term memory: user_memory key/value (Supabase)
                                                          ├─ Manual Claude tool-use loop (capture_lead, check_registration_status)
                                                          └─ after(): async fact-extraction → user_memory upsert
```

All three surfaces (Telegram, the `/chat` page, and the embeddable widget)
call into the exact same `respond()` function in `lib/brain/respond.ts`. That
function is the entire "brain": it's the only place RAG retrieval, memory
loading, and the Claude tool-use loop happen. Each surface's route handler is
a thin adapter that translates its specific transport (Telegram's webhook
format, an SSE stream for the browser) into a call to `respond()`.

## Identity model

Every surface resolves to a `user_key = "<channel>:<external_id>"`:

- **Telegram** uses the Telegram chat id, which is already a stable identity.
- **Web/widget** use a UUID the browser generates once and stores in
  `localStorage` (`components/ChatPanel.tsx`).

Each `user_key` maps to exactly **one** ongoing conversation
(`lib/brain/identity.ts`). This mirrors how a Telegram chat naturally behaves
and avoids building multi-session/thread management this project doesn't
need. A consequence: the web `/chat` page and the widget are treated as
distinct identities even on the same browser (different `localStorage` keys),
since they're explicitly separate surfaces in the spec.

## RAG

`knowledge/*.md` → `scripts/ingest.ts` chunks each file by paragraph (merged
up to ~800 chars), embeds chunks via OpenAI `text-embedding-3-small`, and
inserts them into the `documents` table (pgvector, HNSW cosine index). At
query time, `lib/brain/rag/retrieve.ts` embeds the user's message and calls
the `match_documents` Postgres RPC for the top-k most similar chunks, which
get injected into the system prompt.

## Memory

- **Short-term**: the last 20 messages for the conversation, read directly
  from the `messages` table (`lib/brain/memory/shortTerm.ts`) and passed as
  the model's message history. No summarization — just a sliding window.
- **Long-term**: durable facts about a user (name, preferences, goals) stored
  as rows in `user_memory`, keyed by `(user_key, fact_key)`
  (`lib/brain/memory/longTerm.ts`). These get loaded into the system prompt on
  every turn.

  Long-term memory is populated **automatically**, not via a tool exposed to
  the model. After every turn, `lib/brain/memory/extractFacts.ts` runs a
  separate, cheap call (`claude-haiku-4-5`, structured-output JSON) that looks
  at the latest exchange plus the user's existing known facts and decides
  whether anything new and durable was shared. This runs inside Next's
  `after()`, so it never blocks the user-facing response. It's deliberately
  kept invisible to the main model's tool-choice decision so the project's
  exactly-two-tools requirement stays unambiguous.

## Tools (function calling)

Exactly two, per spec (`lib/brain/tools.ts`):

1. **`capture_lead`** — saves name/email/phone/notes into the `leads` table.
   Lead generation.
2. **`check_registration_status`** — looks up a row in `registrations` by
   email or reference code. Registration status check.

The brain runs a manual agentic loop against the raw Anthropic Messages API
(`lib/brain/respond.ts`) rather than the SDK's tool-runner helper, because it
needs to execute tools against Supabase and persist messages itself between
iterations. The loop is hard-capped at 5 iterations; on the last allowed
iteration it sets `tool_choice: {type: "none"}` so the model is forced to
produce a final text answer no matter what, guaranteeing the user always gets
a reply even if something is looping.

## Streaming — a deliberate simplification

`/api/chat` returns Server-Sent Events, but the brain itself does not stream
token-by-token from Claude. The manual tool-use loop needs each call's
complete response to inspect `stop_reason` and any `tool_use` blocks before
deciding whether to continue — there's no clean way to know in advance which
iteration will be the "final" one to stream live. Instead, once the loop
produces the complete final answer, the route handler chunks it word-by-word
over SSE with a small delay, giving a progressive-rendering UX without the
complexity of detecting tool calls mid-stream.

**To upgrade to true token streaming**: once a loop iteration's `stop_reason`
is known to not be `tool_use` (i.e. it's the final answer), that specific
call could be re-issued with `client.messages.stream()` instead. This wasn't
necessary for this project's scope.

## Widget architecture — iframe, not a web component

`widget/src/widget.ts` (bundled to `public/widget.js` via esbuild) injects a
floating bubble button into the host page. Clicking it creates an `<iframe>`
pointing at this same app's `/widget-frame` route. This means the actual chat
traffic is same-origin from the iframe's perspective — no CORS configuration
needed for the chat calls themselves, full CSS/JS isolation from the host
page for free.

**Alternative considered**: a shadow-DOM web component that fetches
`/api/chat` directly cross-origin. This would give smoother auto-resize and
mobile-keyboard behavior, at the cost of needing to get CORS preflight
handling exactly right. `/api/chat` already has basic CORS headers + an
`OPTIONS` handler (`lib/cors.ts`) in case this is worth revisiting later — the
iframe path just doesn't need them today.

## Telegram-specific handling

Telegram expects an HTTP response within roughly 5 seconds or it considers
delivery failed and retries. The brain's RAG + tool loop + Claude calls
routinely take much longer than that. So `app/api/telegram/webhook/route.ts`:

1. Acks immediately (`200 OK`) before doing any real work.
2. Does the actual `respond()` call and the `sendMessage` reply inside Next's
   `after()`, which extends the serverless invocation's lifetime for
   exactly this "more work after responding" pattern.
3. Dedupes on `update_id` via a `telegram_processed_updates` table — Telegram
   will retry the webhook regardless of how fast the ack was, since
   "acked but not yet replied" still looks like a pending delivery to it.

## Deliberately out of scope

- User authentication/login.
- An admin dashboard for browsing `leads`/`registrations` (use the Supabase
  table editor for now).
- Production rate-limiting/abuse prevention on `/api/chat`.
- An automated test suite or CI pipeline.
- Row-Level Security — every table is accessed exclusively server-side via
  the service-role key, so RLS is left disabled by design, not oversight.

These are reasonable next steps for a production version but were out of
scope for this assignment's MVP.
