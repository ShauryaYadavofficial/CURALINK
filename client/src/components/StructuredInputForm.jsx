import { useState } from "react";
import { useChat } from "../context/ChatContext";

export default function StructuredInputForm({ onComplete }) {
  const { setPatientContext, sendMessage } = useChat();

  const [form, setForm] = useState({
    name: "",
    disease: "",
    additionalQuery: "",
    location: "",
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.disease.trim()) return;

    setPatientContext({
      name: form.name,
      disease: form.disease,
      location: form.location,
    });

    onComplete();

    // Kick off first search automatically
    const query = form.additionalQuery.trim()
      ? `${form.additionalQuery} for ${form.disease}`
      : `Latest research and treatments for ${form.disease}`;

    await sendMessage(query);
  };

  return (
    <div className="w-full max-w-lg animate-fade-in">
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 mb-4">
          <span className="text-2xl">🧬</span>
        </div>
        <h1 className="text-3xl font-bold text-white">Curalink</h1>
        <p className="text-gray-400 mt-2 text-sm">
          AI-powered medical research assistant
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="card flex flex-col gap-4 shadow-2xl"
      >
        <div className="flex flex-col gap-1">
          <label className="text-sm text-gray-400 font-medium">
            Patient Name
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g. John Smith"
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5
                       text-white placeholder-gray-500 focus:outline-none
                       focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm text-gray-400 font-medium">
            Disease / Condition{" "}
            <span className="text-red-400">*</span>
          </label>
          <input
            name="disease"
            value={form.disease}
            onChange={handleChange}
            placeholder="e.g. Parkinson's disease"
            required
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5
                       text-white placeholder-gray-500 focus:outline-none
                       focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm text-gray-400 font-medium">
            Additional Query (optional)
          </label>
          <input
            name="additionalQuery"
            value={form.additionalQuery}
            onChange={handleChange}
            placeholder="e.g. Deep Brain Stimulation"
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5
                       text-white placeholder-gray-500 focus:outline-none
                       focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm text-gray-400 font-medium">
            Location (optional)
          </label>
          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="e.g. Toronto, Canada"
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5
                       text-white placeholder-gray-500 focus:outline-none
                       focus:border-blue-500 transition-colors"
          />
        </div>

        <button type="submit" className="btn-primary mt-2 text-center">
          Start Research Session →
        </button>
      </form>
    </div>
  );
}