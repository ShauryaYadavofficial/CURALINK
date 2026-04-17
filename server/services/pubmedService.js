// server/services/pubmedService.js
import axios from "axios";
import { parseStringPromise } from "xml2js";

const BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

/**
 * Extracts publication year from all known PubMed XML paths.
 * PubMed uses different date structures depending on article type.
 * Returns null if year cannot be determined (not 0, which was causing display issues).
 * 
 * IMPORTANT: ArticleDate (publication date) is checked FIRST as it's more accurate than PubDate.
 */
function extractYear(articleData, medline) {
  const paths = [
    // Path 1: Article date (epub) — MOST ACCURATE, checked first
    articleData?.ArticleDate?.[0]?.Year?.[0],

    // Path 2: Journal issue pub date — Year tag
    articleData?.Journal?.[0]?.JournalIssue?.[0]?.PubDate?.[0]?.Year?.[0],

    // Path 3: Journal issue pub date — MedlineDate (e.g. "2021 Jan-Feb")
    articleData?.Journal?.[0]?.JournalIssue?.[0]?.PubDate?.[0]
      ?.MedlineDate?.[0],

    // Path 4: History — pubmed received date
    ...(medline?.History?.[0]?.PubMedPubDate ?? [])
      .filter((d) => d?.$?.PubStatus === "pubmed")
      .map((d) => d?.Year?.[0]),

    // Path 5: DateCompleted
    medline?.DateCompleted?.[0]?.Year?.[0],

    // Path 6: DateRevised
    medline?.DateRevised?.[0]?.Year?.[0],
  ];

  for (const raw of paths) {
    if (!raw) continue;
    // MedlineDate may be "2021 Jan-Feb" — extract first 4-digit year
    const match = String(raw).match(/\b(19|20)\d{2}\b/);
    if (match) {
      const year = parseInt(match[0]);
      // Sanity check — reject future years or clearly invalid dates
      const currentYear = new Date().getFullYear();
      if (year >= 1950 && year <= currentYear + 1) {
        // +1 allows for early online publication
        return year;
      }
    }
  }

  return null; // unknown — use null instead of 0 to distinguish from actual year 0
}

export async function fetchPubMed(query, maxResults = 100) {
  // Step 1: Get IDs
  const searchRes = await axios.get(`${BASE}/esearch.fcgi`, {
    params: {
      db: "pubmed",
      term: query,
      retmax: maxResults,
      sort: "pub date",
      retmode: "json",
    },
  });

  const ids = searchRes.data.esearchresult?.idlist ?? [];
  if (!ids.length) return [];

  // Step 2: Fetch in batches of 50
  const results = [];
  const batchSize = 50;

  for (let i = 0; i < Math.min(ids.length, 100); i += batchSize) {
    const batch = ids.slice(i, i + batchSize);

    const fetchRes = await axios.get(`${BASE}/efetch.fcgi`, {
      params: {
        db: "pubmed",
        id: batch.join(","),
        retmode: "xml",
      },
    });

    const parsed = await parseStringPromise(fetchRes.data, {
      explicitArray: true,
      mergeAttrs: false,
    });

    const articles =
      parsed?.PubmedArticleSet?.PubmedArticle ?? [];

    for (const article of articles) {
      const medline = article?.MedlineCitation?.[0];
      const articleData = medline?.Article?.[0];
      const pmid =
        medline?.PMID?.[0]?._ ?? medline?.PMID?.[0] ?? "";

      // Title
      const title =
        articleData?.ArticleTitle?.[0]?._ ??
        articleData?.ArticleTitle?.[0] ??
        "No title";

      // Abstract — may have multiple structured sections
      const abstractTexts =
        articleData?.Abstract?.[0]?.AbstractText ?? [];
      const abstract = abstractTexts
        .map((a) => (typeof a === "object" ? a._ ?? "" : a))
        .join(" ")
        .trim();

      // Authors
      const authors = (
        articleData?.AuthorList?.[0]?.Author ?? []
      )
        .slice(0, 5)
        .map((a) => {
          const first = a.ForeName?.[0] ?? "";
          const last = a.LastName?.[0] ?? "";
          const collective = a.CollectiveName?.[0] ?? "";
          return collective || `${first} ${last}`.trim();
        })
        .filter(Boolean);

      // Year — use the robust extractor
      const year = extractYear(articleData, medline);

      results.push({
        title: typeof title === "object" ? title._ ?? "No title" : title,
        abstract,
        authors,
        year,
        platform: "PubMed",
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
        pmid: String(pmid),
      });
    }
  }

  return results;
}