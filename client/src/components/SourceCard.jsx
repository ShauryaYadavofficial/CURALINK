export default function SourceCard({ source, index }) {
  return (
    <div
      className="bg-gray-800 rounded-lg p-3 flex flex-col gap-1.5
                 hover:bg-gray-750 transition-colors border border-gray-700"
    >
      {/* Header row */}
      <div className="flex items-start gap-2">
        <span className="text-blue-400 font-mono text-xs mt-0.5 shrink-0">
          [PUB{index}]
        </span>
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-white hover:text-blue-300
                     transition-colors leading-snug line-clamp-2"
        >
          {source.title}
        </a>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400 pl-6">
        <span className="badge bg-gray-700 text-gray-300">
          {source.yearDisplay || "Year unknown"}
        </span>
        <span
          className={`badge ${
            source.platform === "PubMed"
              ? "bg-blue-900 text-blue-300"
              : "bg-purple-900 text-purple-300"
          }`}
        >
          {source.platform}
        </span>
        {source.authors?.length > 0 && (
          <span>{source.authors.slice(0, 3).join(", ")}</span>
        )}
      </div>

      {/* Snippet */}
      {source.snippet && (
        <p className="text-xs text-gray-500 pl-6 line-clamp-2 leading-relaxed">
          {source.snippet}
        </p>
      )}
    </div>
  );
}