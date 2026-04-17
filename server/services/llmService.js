// server/services/llmService.js
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = "llama-3.1-8b-instant";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const DISCLAIMER =
  "This is for informational/research purposes only. Always consult a qualified medical professional before making health decisions.";

export async function generateResponse({
  query,
  disease,
  publications,
  trials,
  conversationHistory,
  contextNote,
  isMultiTopic,
  topics,
}) {
  const pubContext = publications
    .slice(0, 8)
    .map(
      (p, i) =>
        `[PUB${i + 1}] "${p.title}" (${p.year || "Year unknown"}, ${p.platform})\n` +
        `Authors: ${p.authors.slice(0, 3).join(", ") || "Unknown"}\n` +
        `Abstract: ${(p.abstract ?? "No abstract available.").slice(0, 400)}`
    )
    .join("\n\n");

  const trialContext = trials
    .slice(0, 5)
    .map(
      (t, i) =>
        `[TRIAL${i + 1}] "${t.title}"\n` +
        `Status: ${t.status} | Phase: ${t.phase || "N/A"}\n` +
        `Location: ${t.location || "Not specified"}\n` +
        `Contact: ${t.contact || "Not listed"}`
    )
    .join("\n\n");

  const history = conversationHistory
    .slice(-6)
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

  const contextBlock = contextNote
    ? `\n⚠️ IMPORTANT CONTEXT INSTRUCTION: ${contextNote}\n`
    : "";

  // Build topic instruction for multi-topic
  const topicInstruction = isMultiTopic
    ? `The user asked about MULTIPLE topics: ${topics.join(" AND ")}.
- conditionOverview MUST mention ALL of the following topics: ${topics.join(", ")}
- researchInsights MUST include findings for EACH topic separately
- Do NOT focus only on one topic`
    : `The user is asking about: "${disease}"`;

  const prompt = `You are Curalink, an expert AI Medical Research Assistant.
Provide structured, evidence-based, non-hallucinated responses using ONLY the data below.
Always cite sources with tags like [PUB1], [TRIAL2].
${contextBlock}

${topicInstruction}

--- CONVERSATION HISTORY ---
${history || "No prior conversation."}

--- RESEARCH PUBLICATIONS ---
${pubContext || "No publications available for this query."}

--- CLINICAL TRIALS ---
${trialContext || "No clinical trials available for this query."}

--- USER QUERY ---
${query}

STRICT OUTPUT RULES:
1. Return valid JSON only — no markdown, no extra text
2. Every field is REQUIRED — never return null for any field, ever
3. Always use string values, never null
4. If clinical trials are not available, write: "No active clinical trials were retrieved for this specific query."
5. If no research publications exist, write: "Limited publication data was available for this query."
6. researchInsights must have at least 1 item
7. clinicalTrialsSummary must ALWAYS be a non-empty string

Return EXACTLY this JSON structure:
{
  "conditionOverview": "2-4 sentences covering the disease/topic in context of the query. For multiple topics, cover each one.",
  "researchInsights": [
    {
      "insight": "specific finding or fact",
      "sourceRef": "[PUB1] or null if general knowledge",
      "confidence": "high | medium | low"
    }
  ],
  "clinicalTrialsSummary": "A non-empty summary string. If no trials found, write: 'No active clinical trials were retrieved for this specific query.'",
  "recommendation": "Personalized, research-grounded guidance based on query and disease context.",
  "disclaimer": "${DISCLAIMER}"
}`;

  const res = await axios.post(GROQ_URL, {
    model: GROQ_MODEL,
    messages: [
      { 
        role: "system", 
        content: "You are Curalink, an expert AI Medical Research Assistant. Provide structured, evidence-based, non-hallucinated responses using ONLY the provided data. Return valid JSON only with no markdown or extra text." 
      },
      { 
        role: "user", 
        content: prompt 
      }
    ],
    temperature: 0.3,
    max_tokens: 2000,
    response_format: { type: "json_object" }
  }, {
    headers: { 
      "Authorization": `Bearer ${GROQ_API_KEY}`,
      "Content-Type": "application/json"
    }
  });

  let parsed;
  try {
    const content = res.data.choices[0].message.content;
    parsed = JSON.parse(content);
  } catch (err) {
    console.error("Error parsing Groq response:", err);
    parsed = {};
  }

  // Enforce non-null fallbacks for every field
  return {
    conditionOverview:
      parsed.conditionOverview ||
      `Research summary for: ${disease || query}`,
    researchInsights:
      Array.isArray(parsed.researchInsights) &&
      parsed.researchInsights.length > 0
        ? parsed.researchInsights
        : [
            {
              insight:
                "Insufficient data was retrieved to generate specific insights. Try a more specific query.",
              sourceRef: null,
              confidence: "low",
            },
          ],
    clinicalTrialsSummary:
      parsed.clinicalTrialsSummary ||
      "No active clinical trials were retrieved for this query.",
    recommendation:
      parsed.recommendation ||
      "Please consult a medical professional for personalized guidance.",
    disclaimer: DISCLAIMER,
  };
}