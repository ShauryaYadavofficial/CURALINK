import { useEffect, useState } from "react";
import axios from "axios";
import { useChat } from "../context/ChatContext";
import { getFullApiUrl } from "../utils/apiConfig.js";

export default function Sidebar() {
  const { sessionId, loadSession, clearSession } = useChat();
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    axios
      .get(getFullApiUrl("/api/session"))
      .then((r) => setSessions(r.data))
      .catch(console.error);
  }, [sessionId]);

  return (
    <aside className="hidden md:flex flex-col w-64 bg-gray-900 border-r
                      border-gray-800 p-4 gap-3 overflow-y-auto shrink-0">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-white text-sm">Sessions</span>
        <button
          onClick={clearSession}
          className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
        >
          + New
        </button>
      </div>

      <div className="flex flex-col gap-1">
        {sessions.map((s) => (
          <button
            key={s.sessionId}
            onClick={() => loadSession(s.sessionId)}
            className={`text-left rounded-lg px-3 py-2 text-sm transition-colors
                        ${
                          s.sessionId === sessionId
                            ? "bg-blue-600 text-white"
                            : "text-gray-400 hover:bg-gray-800 hover:text-white"
                        }`}
          >
            <div className="font-medium truncate">
              {s.patientContext?.disease || "Unknown condition"}
            </div>
            <div className="text-xs opacity-60 mt-0.5">
              {new Date(s.updatedAt).toLocaleDateString()}
            </div>
          </button>
        ))}

        {sessions.length === 0 && (
          <p className="text-xs text-gray-600 mt-2">No sessions yet</p>
        )}
      </div>
    </aside>
  );
}