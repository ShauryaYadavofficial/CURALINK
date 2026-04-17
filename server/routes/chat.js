// server/routes/chat.js
import express from "express";
import { v4 as uuidv4 } from "uuid";
import Session from "../models/Session.js";
import { expandQuery } from "../services/queryExpander.js";
import { fetchPubMed } from "../services/pubmedService.js";
import { fetchOpenAlex } from "../services/openAlexService.js";
import { fetchClinicalTrials } from "../services/clinicalTrialsService.js";
import { rankResults } from "../services/ranker.js";
import { semanticRerank } from "../services/embeddingsService.js";
import { generateResponse } from "../services/llmService.js";
import {
  deduplicatePublications,
  deduplicateTrials,
} from "../utils/deduplicator.js";

const router = express.Router();

/**
 * Runs full retrieval for a single query string + disease.
 */
async function retrieveForQuery(expandedQ, disease, keyTerms) {
  const [pubmedRaw, openAlexRaw, trialsRaw] = await Promise.allSettled([
    fetchPubMed(expandedQ, 100),
    fetchOpenAlex(expandedQ, 100),
    fetchClinicalTrials(disease, expandedQ, 50),
  ]);

  const rawPubs = [
    ...(pubmedRaw.status === "fulfilled" ? pubmedRaw.value : []),
    ...(openAlexRaw.status === "fulfilled" ? openAlexRaw.value : []),
  ];

  return {
    publications: deduplicatePublications(rawPubs),
    trials: deduplicateTrials(
      trialsRaw.status === "fulfilled" ? trialsRaw.value : []
    ),
  };
}

router.post("/", async (req, res) => {
  try {
    const {
      sessionId: existingSessionId,
      message,
      patientContext,
    } = req.body;

    // Load or create session
    let session = existingSessionId
      ? await Session.findOne({ sessionId: existingSessionId })
      : null;

    if (!session) {
      session = new Session({
        sessionId: uuidv4(),
        patientContext: patientContext ?? {},
        messages: [],
      });
    }

    const currentDisease =
      session.patientContext?.disease ??
      patientContext?.disease ??
      "";

    // ── Step 1: Smart expansion ──────────────────────────────────────────
    const {
      expandedQuery,
      keyTerms,
      intent,
      resolvedDisease,
      topics,
      contextSwitched,
      classificationReason,
      searchStrategy,
      isMultiTopic,
      queries,
    } = await expandQuery(message, currentDisease, session.messages);

    // ── Step 2: Update tracked disease if switched ───────────────────────
    if (contextSwitched && resolvedDisease) {
      session.patientContext = {
        ...session.patientContext,
        disease: resolvedDisease,
      };
    }

    // ── Step 3: Retrieval ─────────────────────────────────────────────────
    let rankedPubs = [];
    let rankedTrials = [];

    if (intent !== "general") {
      if (isMultiTopic && queries?.length >= 2) {
        // Run retrieval for each topic in parallel
        const perTopicResults = await Promise.all(
          queries.map((q) =>
            retrieveForQuery(q.expandedQuery, q.topic, q.keyTerms)
          )
        );

        // Merge all results across topics — keep them all before ranking
        const allPubs = perTopicResults.flatMap((r) => r.publications);
        const allTrials = perTopicResults.flatMap((r) => r.trials);

        const mergedPubs = deduplicatePublications(allPubs);
        const mergedTrials = deduplicateTrials(allTrials);

        // Rank across combined key terms from all topics
        let bm25PubsRanked = rankResults(mergedPubs, keyTerms).slice(0, 12);
        let bm25TrialsRanked = rankResults(mergedTrials, keyTerms, "trial").slice(0, 8);

        // Optional: Apply semantic re-ranking for better relevance (graceful degradation)
        rankedPubs = await semanticRerank(
          bm25PubsRanked,
          expandedQuery
        ).then((result) => result.slice(0, 8))
          .catch(() => bm25PubsRanked.slice(0, 8)); // Fallback to BM25 if embeddings fail

        rankedTrials = await semanticRerank(
          bm25TrialsRanked,
          expandedQuery
        ).then((result) => result.slice(0, 5))
          .catch(() => bm25TrialsRanked.slice(0, 5)); // Fallback to BM25 if embeddings fail
      } else {
        // Single topic retrieval
        const { publications, trials } = await retrieveForQuery(
          expandedQuery,
          resolvedDisease,
          keyTerms
        );

        let bm25PubsRanked = rankResults(publications, keyTerms).slice(0, 12);
        let bm25TrialsRanked = rankResults(trials, keyTerms, "trial").slice(0, 8);

        // Optional: Apply semantic re-ranking for better relevance (graceful degradation)
        rankedPubs = await semanticRerank(
          bm25PubsRanked,
          expandedQuery
        ).then((result) => result.slice(0, 8))
          .catch(() => bm25PubsRanked.slice(0, 8));

        rankedTrials = await semanticRerank(
          bm25TrialsRanked,
          expandedQuery
        ).then((result) => result.slice(0, 5))
          .catch(() => bm25TrialsRanked.slice(0, 5));
      }
    }

    // ── Step 4: Build context note for LLM ──────────────────────────────
    let contextNote = null;
    if (isMultiTopic) {
      contextNote = `The user is asking about MULTIPLE topics: ${topics.join(
        " AND "
      )}. Your response MUST address EACH topic. Do not focus only on one.`;
    } else if (contextSwitched) {
      contextNote = `The user switched from "${currentDisease}" to "${resolvedDisease}". Focus ONLY on the new topic.`;
    }

    // ── Step 5: LLM reasoning ────────────────────────────────────────────
    const llmResponse = await generateResponse({
      query: message,
      disease: resolvedDisease,
      publications: rankedPubs,
      trials: rankedTrials,
      conversationHistory: session.messages,
      contextNote,
      isMultiTopic,
      topics,
    });

    // ── Step 6: Persist ──────────────────────────────────────────────────
    const assistantMessage = {
      role: "assistant",
      content: JSON.stringify(llmResponse),
      sources: rankedPubs.map((p) => ({
        title: p.title,
        authors: p.authors,
        year: p.year ?? null,
        yearDisplay: p.year ? String(p.year) : "Year unknown",
        platform: p.platform,
        url: p.url,
        snippet: (p.abstract ?? "").slice(0, 200),
      })),
      trials: rankedTrials,
    };

    session.messages.push({ role: "user", content: message });
    session.messages.push(assistantMessage);
    session.updatedAt = new Date();
    await session.save();

    res.json({
      sessionId: session.sessionId,
      response: llmResponse,
      sources: assistantMessage.sources,
      trials: assistantMessage.trials,
      meta: {
        expandedQuery,
        intent,
        resolvedDisease,
        topics,
        contextSwitched,
        classificationReason,
        searchStrategy,
        isMultiTopic,
      },
    });
  } catch (err) {
    console.error("Chat route error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;