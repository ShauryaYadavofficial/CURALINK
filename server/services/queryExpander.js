// server/services/queryExpander.js
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = "llama-3.1-8b-instant";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

async function callLLM(prompt) {
  const res = await axios.post(GROQ_URL, {
    model: GROQ_MODEL,
    messages: [
      { 
        role: "system", 
        content: "You are a medical query classification and optimization assistant. Return only valid JSON with no markdown or extra text." 
      },
      { 
        role: "user", 
        content: prompt 
      }
    ],
    temperature: 0.1,
    max_tokens: 600,
    response_format: { type: "json_object" }
  }, {
    headers: { 
      "Authorization": `Bearer ${GROQ_API_KEY}`,
      "Content-Type": "application/json"
    }
  });
  return res.data.choices[0].message.content;
}

/**
 * Step 1 — Classify intent with enhanced multi-topic detection.
 *
 * Intents:
 *   followup   → same disease/topic, keep context
 *   newtopic   → single new disease, replace context
 *   multitopic → user mentions TWO distinct diseases/topics in one query
 *   general    → no disease context
 */
async function classifyIntent(query, currentDisease, recentMessages) {
  const history = recentMessages
    .slice(-4)
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n");

  const prompt = `You are a medical query classifier.

⚠️ CRITICAL: The user's CURRENT QUERY ALWAYS takes precedence over previous topics.
If the new query mentions a different disease, treat it as a NEW TOPIC even if we discussed something else.

Current tracked disease: "${currentDisease || "none"}"

Recent conversation:
${history || "none"}

New user query: "${query}"

⚠️ REMEMBER: Classify based on the new query, not conversation history.

Classify the query into one of these intents:

"followup"   - Still about the SAME disease as the current tracked disease.
               Example: current="Parkinson's", query="what about DBS side effects"

"newtopic"   - Introduces ONE completely different medical condition.
               Example: current="Parkinson's", query="tell me about heart attack prevention"

"multitopic" - The query mentions TWO OR MORE distinct medical conditions.
               Look for keywords: "and", "combined with", "both", "compare", "versus", "vs", "&".
               Example: "explain Parkinson's disease and heart attack together"
               Example: "Parkinson's vs Alzheimer's"
               Example: "heart disease & diabetes treatment"

"general"    - No specific disease at all. Greetings, meta questions, etc.

Return ONLY this JSON:
{
  "intent": "followup" | "newtopic" | "multitopic" | "general",
  "reasoning": "one sentence",
  "detectedDisease": "primary new disease if newtopic, null otherwise",
  "detectedTopics": ["disease1", "disease2"] 
}

Note: detectedTopics is only populated for multitopic intent.`;

  try {
    return JSON.parse(await callLLM(prompt));
  } catch {
    return {
      intent: "followup",
      reasoning: "Classification parse failed.",
      detectedDisease: null,
      detectedTopics: [],
    };
  }
}

/**
 * Step 2 — Build expanded query based on intent.
 * For multitopic, builds TWO separate queries to run in parallel.
 */
async function buildExpandedQuery(
  query,
  resolvedDisease,
  intent,
  topics,
  recentMessages
) {
  const history = recentMessages
    .slice(-4)
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n");

  // For multitopic — generate one query per topic
  if (intent === "multitopic" && topics.length >= 2) {
    const prompt = `You are a medical research query optimizer.

The user wants information on MULTIPLE topics: ${topics.join(", ")}

User query: "${query}"

Generate one optimized PubMed/OpenAlex search query PER topic.
Each query should be focused, use medical terminology, and be under 10 words.

Return ONLY this JSON:
{
  "queries": [
    { "topic": "${topics[0]}", "expandedQuery": "...", "keyTerms": ["...", "..."] },
    { "topic": "${topics[1]}", "expandedQuery": "...", "keyTerms": ["...", "..."] }
  ],
  "combinedKeyTerms": ["term1", "term2", "term3"]
}`;

    try {
      const parsed = JSON.parse(await callLLM(prompt));
      return {
        expandedQuery: parsed.queries
          .map((q) => q.expandedQuery)
          .join(" | "),
        queries: parsed.queries,
        keyTerms: parsed.combinedKeyTerms ?? topics,
        searchStrategy: `Multi-topic parallel retrieval for: ${topics.join(", ")}`,
        isMultiTopic: true,
      };
    } catch {
      // Fallback: one query per topic manually
      return {
        expandedQuery: topics.join(" AND "),
        queries: topics.map((t) => ({ topic: t, expandedQuery: t, keyTerms: [t] })),
        keyTerms: topics,
        searchStrategy: "Fallback multi-topic.",
        isMultiTopic: true,
      };
    }
  }

  // Single topic expansion
  const contextInstruction =
    intent === "followup"
      ? `FOLLOW-UP: Must include "${resolvedDisease}" in the query.`
      : `NEW TOPIC: Focus on "${resolvedDisease}" only. Ignore previous disease context.`;

  const prompt = `You are a medical research query optimizer for PubMed and OpenAlex.

${contextInstruction}

Recent conversation:
${history || "none"}

User query: "${query}"
Disease/Topic: "${resolvedDisease}"

Rules:
- Combine the disease with the specific aspect being asked
- Use medical terminology and synonyms
- Under 12 words
- Do NOT invent conditions

Return ONLY this JSON:
{
  "expandedQuery": "optimized search string",
  "keyTerms": ["term1", "term2", "term3"],
  "searchStrategy": "brief note"
}`;

  try {
    const parsed = JSON.parse(await callLLM(prompt));
    return {
      expandedQuery:
        parsed.expandedQuery ?? `${query} ${resolvedDisease}`.trim(),
      keyTerms: parsed.keyTerms ?? [resolvedDisease],
      searchStrategy: parsed.searchStrategy ?? "",
      isMultiTopic: false,
      queries: null,
    };
  } catch {
    return {
      expandedQuery: `${query} ${resolvedDisease}`.trim(),
      keyTerms: [query, resolvedDisease].filter(Boolean),
      searchStrategy: "Fallback concatenation.",
      isMultiTopic: false,
      queries: null,
    };
  }
}

export async function expandQuery(query, currentDisease, conversationHistory) {
  const classification = await classifyIntent(
    query,
    currentDisease,
    conversationHistory
  );

  const { intent, detectedDisease, detectedTopics, reasoning } =
    classification;

  let resolvedDisease = "";
  let contextSwitched = false;
  let topics = [];

  switch (intent) {
    case "followup":
      resolvedDisease = currentDisease || detectedDisease || "";
      contextSwitched = false;
      break;

    case "newtopic":
      resolvedDisease = detectedDisease || query;
      contextSwitched = true;
      break;

    case "multitopic":
      topics = detectedTopics?.length
        ? detectedTopics
        : [currentDisease, detectedDisease].filter(Boolean);
      resolvedDisease = topics.join(" and ");
      contextSwitched = true;
      break;

    case "general":
    default:
      resolvedDisease = "";
      contextSwitched = false;
      break;
  }

  const expansion = await buildExpandedQuery(
    query,
    resolvedDisease,
    intent,
    topics,
    conversationHistory
  );

  return {
    ...expansion,
    intent,
    resolvedDisease,
    topics,
    contextSwitched,
    classificationReason: reasoning,
  };
}