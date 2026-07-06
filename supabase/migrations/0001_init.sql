-- Core schema for the centralized chatbot brain.
-- Run this in the Supabase SQL editor (or via `supabase db push`) before anything else.

create extension if not exists vector;
create extension if not exists pgcrypto; -- gen_random_uuid()

do $$ begin
  create type channel_type as enum ('telegram', 'web', 'widget');
exception
  when duplicate_object then null;
end $$;

-- RAG knowledge base. Populated by scripts/ingest.ts.
create table if not exists documents (
  id bigint generated always as identity primary key,
  content text not null,
  metadata jsonb not null default '{}',
  embedding vector(1536) not null,
  created_at timestamptz not null default now()
);

create index if not exists documents_embedding_idx
  on documents using hnsw (embedding vector_cosine_ops);

-- One conversation per stable identity (channel:external_id). Telegram's chat id
-- is already stable; web/widget use a client-generated UUID persisted in localStorage.
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  channel channel_type not null,
  external_user_id text not null,
  user_key text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists conversations_user_key_idx on conversations (user_key);

-- Short-term memory = the last N rows for a conversation_id, read directly.
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  tool_calls jsonb,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx
  on messages (conversation_id, created_at);

-- Long-term memory: durable facts about a user, persisted across conversations.
-- Populated automatically (not via a tool) by lib/brain/memory/extractFacts.ts.
create table if not exists user_memory (
  id bigint generated always as identity primary key,
  user_key text not null,
  fact_key text not null,
  fact_value text not null,
  updated_at timestamptz not null default now(),
  unique (user_key, fact_key)
);

create index if not exists user_memory_user_key_idx on user_memory (user_key);

-- Tool #1: capture_lead
create table if not exists leads (
  id bigint generated always as identity primary key,
  user_key text,
  name text,
  email text,
  phone text,
  notes text,
  source_channel channel_type not null,
  created_at timestamptz not null default now()
);

-- Tool #2: check_registration_status (seeded with demo rows in 0003_seed_demo_data.sql)
create table if not exists registrations (
  id bigint generated always as identity primary key,
  email text not null,
  reference_code text not null unique,
  status text not null,
  program text,
  created_at timestamptz not null default now()
);

create index if not exists registrations_email_idx on registrations (email);

-- Telegram retries delivery if the webhook doesn't ack fast enough, even
-- though we already acked and are processing in the background. Insert
-- before doing real work; a conflict means "already being handled, skip".
create table if not exists telegram_processed_updates (
  update_id bigint primary key,
  created_at timestamptz not null default now()
);

-- RLS is intentionally left disabled: every table is only ever touched server-side
-- via the service-role key. There is no client-side Supabase access in this project.
