const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export const EMBEDDING_MODEL = "gemini-embedding-001";
// 1536 matches the `vector(1536)` column in the `documents` table migration —
// gemini-embedding-001 supports truncating its native 3072-dim output down to
// this via outputDimensionality (Matryoshka representation learning).
export const EMBEDDING_DIMENSIONS = 1536;

function getApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing GEMINI_API_KEY. Copy .env.example to .env.local and fill in your free Gemini API key from aistudio.google.com/apikey (used for RAG embeddings only)."
    );
  }
  return apiKey;
}

interface EmbedContentResponse {
  embedding: { values: number[] };
}

interface BatchEmbedContentsResponse {
  embeddings: { values: number[] }[];
}

export async function embedText(text: string): Promise<number[]> {
  const apiKey = getApiKey();
  const res = await fetch(
    `${API_BASE}/models/${EMBEDDING_MODEL}:embedContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
        outputDimensionality: EMBEDDING_DIMENSIONS,
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini embedContent failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as EmbedContentResponse;
  return data.embedding.values;
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const apiKey = getApiKey();
  const res = await fetch(
    `${API_BASE}/models/${EMBEDDING_MODEL}:batchEmbedContents?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: texts.map((text) => ({
          model: `models/${EMBEDDING_MODEL}`,
          content: { parts: [{ text }] },
          outputDimensionality: EMBEDDING_DIMENSIONS,
        })),
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini batchEmbedContents failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as BatchEmbedContentsResponse;
  return data.embeddings.map((e) => e.values);
}
