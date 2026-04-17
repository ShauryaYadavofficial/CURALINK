// server/services/embeddingsService.js
// Semantic re-ranking using embeddings via Ollama
// This adds semantic understanding beyond BM25 keyword matching

import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "nomic-embed-text";

let modelAvailable = true;

/**
 * Get embedding vector for a text string.
 * Returns a normalized vector, or null if the model is unavailable.
 */
export async function getEmbedding(text) {
  if (!modelAvailable || !text) return null;

  try {
    const res = await axios.post(
      `${OLLAMA_URL}/api/embed`,
      {
        model: EMBEDDING_MODEL,
        input: text,
      },
      { timeout: 5000 } // 5s timeout
    );

    // Ollama returns embeddings array
    const embedding = res.data?.embeddings?.[0];
    if (!embedding) return null;

    // Normalize the embedding vector to unit length (cosine similarity)
    const magnitude = Math.sqrt(
      embedding.reduce((sum, val) => sum + val * val, 0)
    );
    return magnitude > 0 ? embedding.map((val) => val / magnitude) : null;
  } catch (err) {
    // Gracefully degrade if embeddings service is unavailable
    console.warn("Embeddings service unavailable, falling back to BM25:", err.message);
    modelAvailable = false;
    return null;
  }
}

/**
 * Compute cosine similarity between two embedding vectors.
 */
function cosineSimilarity(vec1, vec2) {
  if (!vec1 || !vec2 || vec1.length !== vec2.length) return 0;
  return vec1.reduce((sum, val, i) => sum + val * vec2[i], 0);
}

/**
 * Re-rank items based on semantic similarity to query.
 * This can be composed with BM25 scoring for hybrid ranking.
 */
export async function semanticRerank(items, query, existingScores = null) {
  if (!modelAvailable || items.length === 0) return items;

  try {
    // Get query embedding
    const queryEmbedding = await getEmbedding(query);
    if (!queryEmbedding) return items; // Fall back to input order

    // Get embeddings for item titles + abstracts (for publications)
    // or titles + eligibility (for trials)
    const itemTexts = items.map((item) =>
      (item.title || "") + " " + (item.abstract || item.eligibility || "")
    );

    // Batch embed items for efficiency
    const embeddingsRes = await axios.post(
      `${OLLAMA_URL}/api/embed`,
      {
        model: EMBEDDING_MODEL,
        input: itemTexts,
      },
      { timeout: 10000 } // 10s timeout for batch
    );

    const itemEmbeddings = embeddingsRes.data?.embeddings || [];

    // Compute semantic similarity scores
    const reranked = items.map((item, i) => {
      const itemEmbedding = itemEmbeddings[i];
      const semanticScore = itemEmbedding
        ? cosineSimilarity(queryEmbedding, itemEmbedding)
        : 0;

      // If items already have scores (from BM25), blend them
      // Otherwise, use semantic score alone
      if (existingScores && existingScores[i]) {
        // Hybrid: 60% semantic + 40% existing BM25 score
        const blended = semanticScore * 0.6 + existingScores[i] * 0.4;
        return { ...item, _semanticScore: semanticScore, _blendedScore: blended };
      }
      return { ...item, _semanticScore: semanticScore };
    });

    // Sort by blended score if available, otherwise by semantic score
    return reranked.sort((a, b) => {
      const scoreA = a._blendedScore ?? a._semanticScore ?? 0;
      const scoreB = b._blendedScore ?? b._semanticScore ?? 0;
      return scoreB - scoreA;
    });
  } catch (err) {
    console.warn("Semantic re-ranking failed, using original order:", err.message);
    modelAvailable = false;
    return items;
  }
}
