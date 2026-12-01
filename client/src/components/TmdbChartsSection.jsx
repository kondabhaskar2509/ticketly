import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaFire, FaGlobeAsia, FaStar, FaTicketAlt } from "react-icons/fa";
import { Reveal } from "./ui/Reveal";

const CHART_TABS = [
  { id: "southIndian", label: "South Indian Top", subtitle: "Tamil • Telugu • Malayalam • Kannada" },
  { id: "hindi", label: "Hindi Top Charts", subtitle: "Trending Bollywood releases" },
  { id: "english", label: "Popular English", subtitle: "Global blockbusters" },
  { id: "nowPlaying", label: "Now Playing India", subtitle: "In theatres right now" },
];

const TmdbChartsSection = ({ limit = 10, compact = false }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("southIndian");
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadCharts = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${process.env.BACKEND}/tmdb/charts`);
        if (!res.ok) throw new Error("Unable to load live TMDB charts");
        const data = await res.json();
        if (active) setCharts(data);
      } catch (err) {
        if (active) setError(err.message || "TMDB charts unavailable");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCharts();
    return () => {
      active = false;
    };
  }, []);

  const currentTabMeta = CHART_TABS.find((t) => t.id === activeTab) || CHART_TABS[0];
  const items = ((charts && charts[activeTab]) || []).slice(0, limit);

  return (
    <section className={compact ? "space-y-6" : "max-w-7xl mx-auto px-4 sm:px-6 pt-16 space-y-6"}>
      <Reveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-emerald-400">
              <FaGlobeAsia /> Live TMDB Box Office &amp; Ratings
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1 flex items-center gap-2.5">
              Top Indian &amp; Global Charts
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Live Online
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              {currentTabMeta.subtitle} — open any film for online critic reviews, trailers &amp; instant seat booking.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CHART_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    selected
                      ? "bg-emerald-500 text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
                      : "bg-[#0b120f] border border-emerald-500/20 text-zinc-300 hover:border-emerald-400/50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </Reveal>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-[#0b120f] border border-emerald-500/10 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="emerald-card p-6 text-sm text-zinc-400 flex items-center justify-between gap-4">
          <span>{error}</span>
          <span className="text-xs font-mono text-emerald-400">TMDB Live Feed</span>
        </div>
      ) : items.length === 0 ? (
        <div className="emerald-card p-8 text-center text-zinc-400">
          No chart entries available right now for {currentTabMeta.label}.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {items.map((movie, idx) => (
            <Reveal key={`${activeTab}-${movie.tmdbId}`} delay={Math.min(idx * 40, 240)}>
              <div
                onClick={() => navigate(`/tmdb/${movie.tmdbId}`)}
                className="emerald-card group overflow-hidden cursor-pointer flex flex-col h-full"
              >
                <div className="relative aspect-[2/3] overflow-hidden bg-zinc-900">
                  {movie.poster ? (
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500 font-mono">
                      No Poster
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050807] via-transparent to-transparent opacity-85" />

                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[10px] font-mono uppercase text-emerald-300 border border-emerald-500/30">
                    {movie.language}
                  </span>

                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-[11px] font-semibold text-amber-300 border border-amber-400/30">
                    <FaStar className="text-[10px]" />
                    {movie.rating > 0 ? movie.rating : "NR"}
                  </span>

                  <span className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-mono text-zinc-300">
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <FaFire className="text-[10px]" /> #{idx + 1}
                    </span>
                    <span className="inline-flex items-center gap-1 text-zinc-200 opacity-0 group-hover:opacity-100 transition">
                      <FaTicketAlt className="text-[10px] text-emerald-400" /> Reviews &amp; Book
                    </span>
                  </span>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-1">
                  <h3 className="font-semibold text-sm text-white group-hover:text-emerald-300 transition line-clamp-1">
                    {movie.title}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-1">
                    {movie.releaseYear}
                    {movie.genres?.length > 0 ? ` • ${movie.genres.slice(0, 2).join(", ")}` : ""}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
};

export default TmdbChartsSection;

