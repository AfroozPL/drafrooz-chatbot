-- RAG similarity search RPC, called from lib/brain/rag/retrieve.ts via supabase.rpc().
create or replace function match_documents (
  query_embedding vector(1536),
  match_threshold float default 0.3,
  match_count int default 4
)
returns table (
  id bigint,
  content text,
  metadata jsonb,
  similarity float
)
language sql stable
as $$
  select
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  where 1 - (documents.embedding <=> query_embedding) > match_threshold
  order by documents.embedding <=> query_embedding asc
  limit least(match_count, 50);
$$;
