/**
 * Deduplicates publications by title similarity and DOI.
 * Keeps the entry with the most data (longer abstract wins).
 */

function normalizeTitle(title = "") {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titleSimilarity(a, b) {
  const tokensA = new Set(normalizeTitle(a).split(" "));
  const tokensB = new Set(normalizeTitle(b).split(" "));
  const intersection = [...tokensA].filter((t) => tokensB.has(t)).length;
  const union = new Set([...tokensA, ...tokensB]).size;
  return union === 0 ? 0 : intersection / union; // Jaccard
}

export function deduplicatePublications(publications, threshold = 0.85) {
  const seen = [];

  for (const pub of publications) {
    // Check DOI match first (exact dedup)
    if (pub.doi) {
      const doiMatch = seen.find(
        (s) => s.doi && s.doi === pub.doi
      );
      if (doiMatch) {
        // Keep the one with a longer abstract
        if ((pub.abstract?.length ?? 0) > (doiMatch.abstract?.length ?? 0)) {
          Object.assign(doiMatch, pub);
        }
        continue;
      }
    }

    // Fuzzy title match
    const titleMatch = seen.find(
      (s) => titleSimilarity(s.title, pub.title) >= threshold
    );

    if (titleMatch) {
      if ((pub.abstract?.length ?? 0) > (titleMatch.abstract?.length ?? 0)) {
        Object.assign(titleMatch, pub);
      }
      continue;
    }

    seen.push({ ...pub });
  }

  return seen;
}

export function deduplicateTrials(trials) {
  const seen = new Map();

  for (const trial of trials) {
    if (!seen.has(trial.nctId)) {
      seen.set(trial.nctId, trial);
    }
  }

  return [...seen.values()];
}