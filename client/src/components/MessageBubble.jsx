// client/src/components/MessageBubble.jsx
import { useState } from "react";
import SourceCard from "./SourceCard";
import TrialCard from "./TrialCard";

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end animate-slide-up">
        <div
          className="bg-blue-600 text-white rounded-2xl rounded-tr-sm
                     px-4 py-3 max-w-xl text-sm leading-relaxed"
        >
          {message.content}
        </div>
      </div>
    );
  }

  let parsed = null;
  if (typeof message.content === "object") {
    parsed = message.content;
  } else {
    try {
      parsed = JSON.parse(message.content);
    } catch {
      parsed = null;
    }
  }

  return (
    <div className="flex items-start gap-3 animate-slide-up">
      <div
        className="w-8 h-8 rounded-full bg-blue-600 flex items-center
                   justify-center text-xs font-bold shrink-0 mt-1"
      >
        AI
      </div>

      <div className="flex-1 flex flex-col gap-3 max-w-4xl">
        {parsed ? (
          <StructuredResponse
            parsed={parsed}
            sources={message.sources ?? []}
            trials={message.trials ?? []}
          />
        ) : (
          <div className="card text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
            {message.content}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Collapsible section wrapper ────────────────────────────────────────────────
function CollapsibleSection({
  icon,
  title,
  badge,
  children,
  defaultOpen = false,
  accent = "blue",
}) {
  const [open, setOpen] = useState(defaultOpen);

  const accentMap = {
    blue: "border-blue-800 hover:border-blue-600",
    green: "border-green-900 hover:border-green-700",
    purple: "border-purple-900 hover:border-purple-700",
    yellow: "border-yellow-900 hover:border-yellow-700",
    gray: "border-gray-800 hover:border-gray-600",
  };

  return (
    <div
      className={`bg-gray-900 border rounded-xl overflow-hidden transition-colors
                  ${accentMap[accent] ?? accentMap.blue}`}
    >
      {/* Toggle button */}
      <button
        onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between px-4 py-3
                   hover:bg-gray-800 transition-colors"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-white">
          <span>{icon}</span>
          {title}
          {badge != null && (
            <span className="badge bg-gray-700 text-gray-300 ml-1">
              {badge}
            </span>
          )}
        </span>
        <span
          className={`text-gray-400 text-xs transition-transform duration-200
                      ${open ? "rotate-180" : ""}`}
        >
          ▼
        </span>
      </button>

      {/* Content */}
      {open && (
        <div className="px-4 pb-4 pt-1 flex flex-col gap-3 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}

// ── Main structured response ───────────────────────────────────────────────────
function StructuredResponse({ parsed, sources, trials }) {
  return (
    <div className="flex flex-col gap-2">
      {/* Overview — always visible, no toggle needed for the primary answer */}
      {parsed.conditionOverview && (
        <div className="card border border-blue-900">
          <p className="text-sm text-gray-200 leading-relaxed">
            {parsed.conditionOverview}
          </p>
        </div>
      )}

      {/* Research Insights — toggle */}
      {parsed.researchInsights?.length > 0 && (
        <CollapsibleSection
          icon="📖"
          title="Research Insights"
          badge={parsed.researchInsights.length}
          accent="blue"
        >
          <ul className="flex flex-col gap-2.5">
            {parsed.researchInsights.map((item, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="text-blue-400 mt-0.5 shrink-0">▸</span>
                <span className="text-gray-300 leading-relaxed">
                  {item.insight}
                  {item.sourceRef && (
                    <span className="text-blue-400 font-mono text-xs ml-1">
                      {item.sourceRef}
                    </span>
                  )}
                  {item.confidence && (
                    <ConfidenceBadge level={item.confidence} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </CollapsibleSection>
      )}

      {/* Recommendation — toggle */}
      {parsed.recommendation && (
        <CollapsibleSection
          icon="💡"
          title="Personalized Recommendation"
          accent="green"
        >
          <p className="text-sm text-gray-300 leading-relaxed">
            {parsed.recommendation}
          </p>
        </CollapsibleSection>
      )}

      {/* Clinical Trials Summary — toggle, only if content exists */}
      {parsed.clinicalTrialsSummary && (
        <CollapsibleSection
          icon="🧪"
          title="Clinical Trials Summary"
          badge={trials.length > 0 ? trials.length : null}
          accent="purple"
        >
          <p className="text-sm text-gray-300 leading-relaxed">
            {parsed.clinicalTrialsSummary}
          </p>

          {trials.length > 0 && (
            <div className="flex flex-col gap-2 mt-2">
              {trials.map((t, i) => (
                <TrialCard key={i} trial={t} />
              ))}
            </div>
          )}
        </CollapsibleSection>
      )}

      {/* Publications — toggle */}
      {sources.length > 0 && (
        <CollapsibleSection
          icon="📄"
          title="Publications"
          badge={sources.length}
          accent="gray"
        >
          <div className="flex flex-col gap-2">
            {sources.map((s, i) => (
              <SourceCard key={i} source={s} index={i + 1} />
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* Disclaimer */}
      {parsed.disclaimer && (
        <p className="text-xs text-gray-600 px-1 mt-1">
          ⚠️ {parsed.disclaimer}
        </p>
      )}
    </div>
  );
}

function ConfidenceBadge({ level }) {
  const colors = {
    high: "bg-green-900 text-green-300",
    medium: "bg-yellow-900 text-yellow-300",
    low: "bg-red-900 text-red-300",
  };
  return (
    <span
      className={`badge ml-1.5 ${colors[level] ?? "bg-gray-700 text-gray-300"}`}
    >
      {level}
    </span>
  );
}