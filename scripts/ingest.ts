/**
 * Chunks + embeds + inserts everything under ./knowledge into the `documents`
 * table for RAG. Run with `npm run ingest` after the Supabase migrations have
 * been applied and .env.local has real Supabase and OpenAI key values.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import fs from "node:fs";
import path from "node:path";
import { embedTexts } from "@/lib/openai/embeddings";
import { getSupabase } from "@/lib/supabase/server";

const KNOWLEDGE_DIR = path.join(process.cwd(), "knowledge");
const MAX_CHUNK_CHARS = 800;

function chunkText(text: string, maxChars = MAX_CHUNK_CHARS): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;
    if (candidate.length > maxChars && current) {
      chunks.push(current);
      current = paragraph;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);

  return chunks;
}

async function main() {
  if (!fs.existsSync(KNOWLEDGE_DIR)) {
    console.log(`No ./knowledge directory found at ${KNOWLEDGE_DIR} — nothing to ingest.`);
    return;
  }

  const files = fs.readdirSync(KNOWLEDGE_DIR).filter((f) => f.endsWith(".md"));
  if (files.length === 0) {
    console.log("No .md files found in ./knowledge — nothing to ingest.");
    return;
  }

  const supabase = getSupabase();

  // Re-running ingest should replace the corpus, not append duplicates.
  const { error: deleteError } = await supabase.from("documents").delete().gte("id", 0);
  if (deleteError) throw deleteError;

  for (const file of files) {
    const content = fs.readFileSync(path.join(KNOWLEDGE_DIR, file), "utf-8");
    const chunks = chunkText(content);

    console.log(`Embedding ${chunks.length} chunk(s) from ${file}...`);
    const embeddings = await embedTexts(chunks);

    const rows = chunks.map((chunk, i) => ({
      content: chunk,
      metadata: { source: file, chunk_index: i },
      embedding: embeddings[i],
    }));

    const { error: insertError } = await supabase.from("documents").insert(rows);
    if (insertError) throw insertError;
  }

  console.log(`Ingestion complete: ${files.length} file(s) processed.`);
}

main().catch((err) => {
  console.error("Ingestion failed:", err);
  process.exit(1);
});
