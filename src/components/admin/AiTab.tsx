import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Loader2, AlertCircle } from "lucide-react";
import { askGemini, isGeminiConfigured, type GeminiMessage } from "../../services/gemini";
import type { Lead } from "../../services/leads";

type ChatEntry = {
  role: "user" | "model";
  text: string;
};

const QUICK_PROMPTS = [
  { label: "Pipeline summary", prompt: "Give me a quick summary of my current leads pipeline. How many in each stage? Any patterns?" },
  { label: "Priority actions", prompt: "Which leads need immediate attention? What should I do next for each one?" },
  { label: "Conversion insights", prompt: "Analyze my conversion rate. How many leads did I close vs lose? What can I improve?" },
  { label: "Follow-up drafts", prompt: "Write short WhatsApp follow-up messages for any leads that haven't been contacted yet or are waiting for a quote." },
];

function buildSystemContext(leads: Lead[]): string {
  if (leads.length === 0) return "There are no leads in the system yet.";

  const lines = leads.map((l) =>
    `- ${l.name} | ${l.service} | Status: ${l.status} | Suburb: ${l.suburb || "N/A"} | Area: ${l.estimatedArea || "N/A"}m² | Urgency: ${l.urgency || "N/A"} | Property: ${l.propertyType || "N/A"} | Notes: ${l.notes || "none"} | Date: ${l.createdAt.toISOString().slice(0, 10)}`
  );

  return `You are the AI assistant for BrushCraft Painting, a professional house painting business in Sydney, Australia. You help the business owner manage leads and grow the business.

Current leads data:
${lines.join("\n")}

Total: ${leads.length} leads.

Guidelines:
- Be concise and actionable. Use bullet points.
- Reference leads by name when giving advice.
- Suggest specific next steps, not vague recommendations.
- When writing messages, keep them professional but friendly, suited for WhatsApp.
- Amounts in AUD. Suburb names are in Sydney/NSW.
- Respond in the same language the user writes in (English or Spanish).`;
}

export default function AiTab({ leads }: { leads: Lead[] }) {
  const [chat, setChat] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userEntry: ChatEntry = { role: "user", text: text.trim() };
    setChat((prev) => [...prev, userEntry]);
    setInput("");
    setLoading(true);

    try {
      const systemContext = buildSystemContext(leads);
      const fullPrompt = `${systemContext}\n\nUser question: ${text.trim()}`;

      const history: GeminiMessage[] = chat.map((c) => ({
        role: c.role,
        parts: [{ text: c.text }],
      }));

      const response = await askGemini(fullPrompt, history);
      setChat((prev) => [...prev, { role: "model", text: response }]);
    } catch (err) {
      const message =
        err instanceof Error && err.message === "GEMINI_NOT_CONFIGURED"
          ? "Gemini API key not configured. Add VITE_GEMINI_API_KEY to your environment variables."
          : "Failed to get a response. Check your API key and try again.";
      setChat((prev) => [...prev, { role: "model", text: message }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100">
            <Sparkles size={18} className="text-purple-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">AI Assistant</h2>
            <p className="text-xs text-slate-400">Powered by Gemini</p>
          </div>
        </div>
        {!isGeminiConfigured && (
          <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            <AlertCircle size={14} />
            API key not set
          </div>
        )}
      </div>

      {/* Quick prompts */}
      {chat.length === 0 && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp.label}
              onClick={() => void sendMessage(qp.prompt)}
              className="rounded-xl border border-slate-200 bg-white p-3 text-left text-sm transition-colors hover:border-purple-200 hover:bg-purple-50"
            >
              <p className="font-semibold text-slate-900">{qp.label}</p>
              <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{qp.prompt}</p>
            </button>
          ))}
        </div>
      )}

      {/* Chat area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 space-y-4"
      >
        {chat.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Sparkles size={32} className="mb-3 text-slate-200" />
            <p className="text-sm text-slate-400">
              Ask anything about your leads, pipeline, or next steps.
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Or use the quick prompts above to get started.
            </p>
          </div>
        )}

        {chat.map((entry, i) => (
          <div
            key={i}
            className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                entry.role === "user"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-50 text-slate-700"
              }`}
            >
              <div className="whitespace-pre-wrap">{entry.text}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-400">
              <Loader2 size={14} className="animate-spin" />
              Thinking...
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your leads, pipeline, follow-ups..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-purple-400/25"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex h-[46px] w-[46px] items-center justify-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-purple-600 disabled:opacity-40"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
