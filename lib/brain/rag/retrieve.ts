import { getSupabase } from "@/lib/supabase/server";
import { embedText } from "@/lib/openai/embeddings";

export interface RetrievedChunk {
  id: number;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
}

/**
 * Embeds the user's query and runs the match_documents Postgres RPC
 * (cosine similarity over pgvector) to find relevant knowledge-base chunks.
 */
export async function retrieveRelevantChunks(
  query: string,
  matchCount = 4,
  matchThreshold = 0.3
): Promise<RetrievedChunk[]> {
  const supabase = getSupabase();
  const embedding = await embedText(query);

  const { data, error } = await supabase.rpc("match_documents", {
    query_embedding: embedding,
    match_threshold: matchThreshold,
    match_count: matchCount,
  });

  if (error) throw error;
  return (data ?? []) as RetrievedChunk[];
}
