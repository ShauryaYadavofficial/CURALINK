import { useState } from "react";
const STATUS_COLORS = {
  RECRUITING: "bg-green-900 text-green-300",
  ACTIVE_NOT_RECRUITING: "bg-yellow-900 text-yellow-300",
  COMPLETED: "bg-gray-700 text-gray-300",
  NOT_YET_RECRUITING: "bg-blue-900 text-blue-300",
  TERMINATED: "bg-red-900 text-red-300",
};

export default function TrialCard({ trial }) {
  const statusColor =
    STATUS_COLORS[trial.status] ?? "bg-gray-700 text-gray-300";

  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-3
                    flex flex-col gap-2">
      {/* Title + status */}
      <div className="flex items-start justify-between gap-2">
        <a
          href={trial.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-white hover:text-blue-300
                     transition-colors leading-snug"
        >
          {trial.title}
        </a>
        <span className={`badge shrink-0 ${statusColor}`}>
          {trial.status?.replace(/_/g, " ")}
        </span>
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap gap-2 text-xs text-gray-400">
        {trial.phase !== "N/A" && (
          <span className="badge bg-indigo-900 text-indigo-300">
            {trial.phase}
          </span>
        )}
        {trial.location && (
          <span>📍 {trial.location}</span>
        )}
        {trial.nctId && (
          <span className="font-mono text-gray-500">{trial.nctId}</span>
        )}
      </div>

      {/* Age eligibility */}
      {(trial.minAge !== "N/A" || trial.maxAge !== "N/A") && (
        <p className="text-xs text-gray-400">
          Age: {trial.minAge} – {trial.maxAge}
        </p>
      )}

      {/* Contact */}
      {trial.contact && trial.contact !== "Not listed" && (
        <p className="text-xs text-gray-400">📧 {trial.contact}</p>
      )}

      {/* Eligibility (collapsible) */}
      {trial.eligibility && trial.eligibility !== "Not specified" && (
        <div>
          <button
            onClick={() => setExpanded((p) => !p)}
            className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
          >
            {expanded ? "Hide" : "Show"} eligibility criteria
          </button>
          {expanded && (
            <p className="text-xs text-gray-500 mt-1 leading-relaxed
                          whitespace-pre-wrap max-h-40 overflow-y-auto">
              {trial.eligibility}
            </p>
          )}
        </div>
      )}
    </div>
  );
}