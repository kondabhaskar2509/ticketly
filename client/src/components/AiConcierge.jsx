import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaCommentDots,
  FaDatabase,
  FaGlobeAsia,
  FaPaperPlane,
  FaRobot,
  FaTimes,
} from "react-icons/fa";

const QUICK_PROMPTS_BY_MODE = {
  local: [
    "New 2024 sci-fi or action movies",
    "Free concerts in Chennai",
    "How do QR e-tickets work?",
    "How long are seats locked?",
  ],
  online: [
    "Top South Indian movies right now",
    "Best trending Hindi hits",
    "Popular English movies on TMDB",
    "Reviews for Dune Part Two",
  ],
};

const INITIAL_MESSAGES = [
  {
    role: "bot",
    mode: "local",
    text: "Hi! I'm Poppy, your Ticketly buddy. Switch between Local (Ticketly shows & help) and Online (live TMDB charts, ratings & reviews) anytime!",
    recommendations: [],
  },
];

const AiConcierge = ({ open, onOpen, onClose }) => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("local");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, loading]);

  const sendMessage = async (textToSend) => {
    const q = (textToSend ?? query).trim();
    if (!q || loading) return;

    const historySnapshot = messages.slice(-6).map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      text: m.text,
    }));

    setQuery("");
    setMessages((prev) => [...prev, { role: "user", mode, text: q }]);
    setLoading(true);

    try {
      const res = await fetch(`${process.env.BACKEND}/ai/concierge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, mode, history: historySnapshot }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          mode: data.mode || mode,
          text:
            data.reply ||
            "I couldn't find an exact answer right now—try asking about a genre, city, or movie review!",
          recommendations: data.recommendations || [],
          poweredBy: data.poweredBy,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          mode,
          text: "Oops! I couldn't reach the server right now. Make sure the backend is running on port 5000.",
          recommendations: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Chat Bubble Button */}
      {!open && (
        <button
          type="button"
          onClick={onOpen}
          className="fixed bottom-5 right-5 z-[85] group flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full bg-emerald-500 text-emerald-950 font-bold text-sm shadow-[0_10px_35px_rgba(16,185,129,0.55)] hover:bg-emerald-400 hover:-translate-y-0.5 transition-all cursor-pointer"
          aria-label="Open Poppy help chat"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-950 opacity-60" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-950" />
          </span>
          <FaCommentDots className="text-base" />
          <span>Ask Poppy</span>
        </button>
      )}

      {/* Floating Chat Window */}
      {open && (
        <div className="fixed bottom-5 right-5 z-[95] w-[calc(100vw-2.5rem)] sm:w-[410px] h-[560px] max-h-[84vh] rounded-3xl bg-[#070d0a]/95 backdrop-blur-xl border border-emerald-500/35 shadow-[0_24px_70px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-emerald-500/20 via-[#0a130f] to-[#0a130f] border-b border-emerald-500/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-emerald-500 text-emerald-950 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.5)]">
                  <FaRobot />
                </span>
                <div>
                  <h3 className="font-display font-bold text-white text-sm flex items-center gap-2">
                    Poppy
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {mode === "online" ? "Online TMDB" : "Local DB"}
                    </span>
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {mode === "online"
                      ? "Live global charts, ratings & reviews"
                      : "Ticketly catalog & instant help"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                aria-label="Minimize Poppy chat"
              >
                <FaTimes />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#060b08] border border-emerald-500/20">
              <button
                type="button"
                onClick={() => setMode("local")}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  mode === "local"
                    ? "bg-emerald-500 text-emerald-950 shadow-sm"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <FaDatabase className="text-[10px]" /> Local Shows
              </button>
              <button
                type="button"
                onClick={() => setMode("online")}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  mode === "online"
                    ? "bg-emerald-500 text-emerald-950 shadow-sm"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <FaGlobeAsia className="text-[10px]" /> Online &amp; Reviews
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                } space-y-2`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-emerald-500 text-emerald-950 font-medium rounded-br-sm"
                      : "bg-[#0d1713] border border-emerald-500/20 text-zinc-200 rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>

                {msg.recommendations?.length > 0 && (
                  <div className="w-full space-y-2 pt-1">
                    {msg.recommendations.map((item) => (
                      <button
                        key={`${item.kind}-${item.id}`}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate(item.route);
                        }}
                        className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0b120f] border border-emerald-500/20 hover:border-emerald-400/60 text-left transition group cursor-pointer"
                      >
                        {item.poster ? (
                          <img
                            src={item.poster}
                            alt={item.title}
                            className="w-10 h-14 rounded-lg object-cover shrink-0 bg-zinc-900"
                          />
                        ) : (
                          <div className="w-10 h-14 rounded-lg bg-zinc-900 border border-white/10 shrink-0 flex items-center justify-center text-[10px] text-zinc-500 font-mono">
                            TMDB
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                            {item.kind === "tmdb" ? "TMDB Live" : item.kind}
                          </span>
                          <h4 className="font-semibold text-white text-xs truncate mt-0.5">
                            {item.title}
                          </h4>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <FaArrowRight className="text-xs text-zinc-500 group-hover:text-emerald-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#0d1713] border border-emerald-500/20 text-xs text-emerald-300">
                <span className="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                Poppy is thinking...
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Quick Chips */}
          <div className="px-3 py-2 border-t border-white/5 flex gap-1.5 overflow-x-auto bg-[#09110d]">
            {(QUICK_PROMPTS_BY_MODE[mode] || QUICK_PROMPTS_BY_MODE.local).map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => sendMessage(sample)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-200 hover:bg-emerald-500/20 shrink-0 transition cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-emerald-500/20 bg-[#0a120e] flex gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask Poppy anything..."
              className="field-input flex-1 py-2 text-xs sm:text-sm"
            />
            <button
              type="submit"
              className="btn-primary px-3.5 py-2"
              disabled={loading || !query.trim()}
              aria-label="Send message"
            >
              <FaPaperPlane className="text-xs" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AiConcierge;
