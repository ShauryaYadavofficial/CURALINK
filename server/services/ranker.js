// server/services/ranker.js

function tokenize(text) {
  return (text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
}

function bm25Score(doc, queryTerms, k1 = 1.5, b = 0.75, avgLen = 150) {
  const tokens = tokenize(
    `${doc.title} ${doc.abstract ?? doc.eligibility ?? ""}`
  );
  const docLen = tokens.length;
  let score = 0;

  const freq = {};
  for (const t of tokens) freq[t] = (freq[t] ?? 0) + 1;

  for (const term of queryTerms) {
    const tf = freq[term] ?? 0;
    if (!tf) continue;
    const numerator = tf * (k1 + 1);
    const denominator =
      tf + k1 * (1 - b + b * (docLen / avgLen));
    score += numerator / denominator;
  }

  return score;
}

function recencyScore(year) {
  // If year is null or 0 (unknown), give it a neutral score, not maximum
  if (!year || year === 0 || year === null) {
    return 0.4; // neutral score for unknown years
  }
  const currentYear = new Date().getFullYear();
  const age = currentYear - year;
  return Math.max(0, 1 - age * 0.08); // decay 8% per year
}

function sourceCredibilityScore(platform) {
  // PubMed is peer-reviewed and highly credible
  // OpenAlex is comprehensive but less filtered
  const scores = {
    PubMed: 1.0,
    OpenAlex: 0.7,
    ClinicalTrials: 0.95,
  };
  return scores[platform] ?? 0.5;
}

function mustHaveKeywordFilter(item, queryTerms) {
  // If the title doesn't contain ANY of the main query terms, heavily penalize it
  // This prevents noise like "Pesticide" results when searching for "Sclerosis"
  const titleLower = (item.title ?? "").toLowerCase();
  const hasMainKeyword = queryTerms.some(
    (term) => titleLower.includes(term.toLowerCase())
  );
  
  // If no main keyword in title, apply heavy penalty (0.2x multiplier)
  // Results without the main disease in title are likely noise/false positives
  return hasMainKeyword ? 1.0 : 0.2;
}

export function rankResults(items, queryTerms, type = "publication") {
  return items
    .map((item) => {
      const bm25 = bm25Score(item, queryTerms);
      const recency = recencyScore(item.year ?? null);
      const credibility = sourceCredibilityScore(item.platform);
      const relevanceFilter = mustHaveKeywordFilter(item, queryTerms);
      
      // Weighted scoring: BM25 (50%) + Recency (25%) + Credibility (25%)
      // Apply relevance filter as multiplier to prevent off-topic noise
      const baseScore = bm25 * 0.5 + recency * 0.25 + credibility * 0.25;
      const finalScore = baseScore * relevanceFilter;
      
      return { ...item, _score: finalScore };
    })
    .sort((a, b) => b._score - a._score);
}