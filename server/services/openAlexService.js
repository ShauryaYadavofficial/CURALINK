// server/services/openAlexService.js
import axios from "axios";

/**
 * Fetch with a primary date-filtered request, then fallback to
 * no-date-filter if results are too sparse.
 */
async function fetchPage(query, page, perPage, extraFilter = "") {
  const baseFilter = "from_publication_date:2018-01-01";
  const filter = extraFilter
    ? `${baseFilter},${extraFilter}`
    : baseFilter;

  const res = await axios.get("https://api.openalex.org/works", {
    params: {
      search: query,
      "per-page": perPage,
      page,
      sort: "relevance_score:desc",
      filter,
    },
    headers: {
      "User-Agent": "Curalink/1.0 (mailto:contact@curalink.app)",
    },
  });

  return res.data?.results ?? [];
}

function mapWork(work) {
  return {
    title: work.title ?? "No title",
    abstract: work.abstract ?? "",
    authors: (work.authorships ?? [])
      .slice(0, 5)
      .map((a) => a.author?.display_name ?? "Unknown"),
    year: work.publication_year ?? 0,
    platform: "OpenAlex",
    url:
      work.primary_location?.landing_page_url ??
      work.open_access?.oa_url ??
      work.id ??
      "",
    doi: work.doi ?? null,
    citedByCount: work.cited_by_count ?? 0,
  };
}

export async function fetchOpenAlex(query, maxResults = 100) {
  const perPage = 50;
  const pages = Math.ceil(maxResults / perPage);
  const results = [];

  for (let page = 1; page <= pages; page++) {
    try {
      const works = await fetchPage(query, page, perPage);

      if (!works.length) break;
      results.push(...works.map(mapWork));
    } catch (err) {
      console.warn(`OpenAlex page ${page} failed:`, err.message);
      break;
    }
  }

  // If we got very few results, retry without strict date filter
  if (results.length < 10) {
    try {
      const res = await axios.get("https://api.openalex.org/works", {
        params: {
          search: query,
          "per-page": 50,
          page: 1,
          sort: "relevance_score:desc",
          // No date filter — wider net
        },
        headers: {
          "User-Agent": "Curalink/1.0 (mailto:contact@curalink.app)",
        },
      });

      const fallback = (res.data?.results ?? []).map(mapWork);
      // Merge, dedup by title later in the pipeline
      results.push(...fallback);
    } catch (err) {
      console.warn("OpenAlex fallback fetch failed:", err.message);
    }
  }

  return results;
}