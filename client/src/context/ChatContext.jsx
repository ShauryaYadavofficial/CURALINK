import {
  createContext,
  useContext,
  useReducer,
  useCallback,
} from "react";
import axios from "axios";
import { getFullApiUrl } from "../utils/apiConfig.js";

const ChatContext = createContext(null);

const initialState = {
  sessionId: null,
  messages: [],
  meta: null,
  patientContext: {
    name: "",
    disease: "",
    location: "",
  },
  isLoading: false,
  error: null,
  expandedQuery: null,
};

function chatReducer(state, action) {
  switch (action.type) {
    case "SET_PATIENT_CONTEXT":
      return { ...state, patientContext: action.payload };

    case "ADD_USER_MESSAGE":
      return {
        ...state,
        messages: [
          ...state.messages,
          { role: "user", content: action.payload },
        ],
        isLoading: true,
        error: null,
      };

    case "ADD_ASSISTANT_MESSAGE":
  return {
    ...state,
    messages: [...state.messages, action.payload],
    isLoading: false,
    sessionId: action.sessionId ?? state.sessionId,
    expandedQuery: action.expandedQuery ?? null,
    meta: action.meta ?? null, // ← add this
    // Update tracked disease if context switched
    patientContext:
      action.meta?.contextSwitched && action.meta?.resolvedDisease
        ? {
            ...state.patientContext,
            disease: action.meta.resolvedDisease,
          }
        : state.patientContext,
  };

    case "SET_ERROR":
      return { ...state, isLoading: false, error: action.payload };

    case "LOAD_SESSION":
      return {
        ...state,
        sessionId: action.payload.sessionId,
        patientContext: action.payload.patientContext,
        messages: action.payload.messages,
      };

    case "CLEAR_SESSION":
      return { ...initialState };

    default:
      return state;
  }
}

export function ChatProvider({ children }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  const setPatientContext = useCallback((context) => {
    dispatch({ type: "SET_PATIENT_CONTEXT", payload: context });
  }, []);

  const sendMessage = useCallback(
    async (message) => {
      if (!message.trim()) return;

      dispatch({
        type: "ADD_USER_MESSAGE",
        payload: message,
      });

      try {
        const { data } = await axios.post(getFullApiUrl("/api/chat"), {
          sessionId: state.sessionId,
          message,
          patientContext: state.patientContext,
        });

        dispatch({
          type: "ADD_ASSISTANT_MESSAGE",
          payload: {
            role: "assistant",
            content: data.response,
            sources: data.sources ?? [],
            trials: data.trials ?? [],
          },
          sessionId: data.sessionId,
          expandedQuery: data.expandedQuery,
          meta: data.meta,
        });
      } catch (err) {
        dispatch({
          type: "SET_ERROR",
          payload:
            err.response?.data?.error ??
            "Something went wrong. Please try again.",
        });
      }
    },
    [state.sessionId, state.patientContext]
  );

  const loadSession = useCallback(async (sessionId) => {
    try {
      const { data } = await axios.get(getFullApiUrl(`/api/session/${sessionId}`));
      dispatch({ type: "LOAD_SESSION", payload: data });
    } catch (err) {
      console.error("Failed to load session:", err);
    }
  }, []);

  const clearSession = useCallback(() => {
    dispatch({ type: "CLEAR_SESSION" });
  }, []);

  return (
    <ChatContext.Provider
      value={{
        ...state,
        setPatientContext,
        sendMessage,
        loadSession,
        clearSession,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used inside ChatProvider");
  return ctx;
}