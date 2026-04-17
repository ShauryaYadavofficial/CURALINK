import { useState } from "react";
import { ChatProvider } from "./context/ChatContext";
import ChatInterface from "./components/ChatInterface";
import StructuredInputForm from "./components/StructuredInputForm";
import Sidebar from "./components/Sidebar";

export default function App() {
  const [setupDone, setSetupDone] = useState(false);

  return (
    <ChatProvider>
      <div className="flex h-screen overflow-hidden bg-gray-950">
        <Sidebar />

        <main className="flex-1 flex flex-col overflow-hidden">
          {!setupDone ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <StructuredInputForm onComplete={() => setSetupDone(true)} />
            </div>
          ) : (
            <ChatInterface />
          )}
        </main>
      </div>
    </ChatProvider>
  );
}