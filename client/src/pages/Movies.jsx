import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaClock, FaFilm, FaSearch } from "react-icons/fa";
import { Reveal } from "../components/ui/Reveal";
import TmdbChartsSection from "../components/TmdbChartsSection";

const Movies = () => {
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    fetch(`${process.env.BACKEND}/movies`)
      .then((res) => res.json())
      .then((data) => setMovies(Array.isArray(data) ? data : []))
      .catch(() => setMovies([]))
      .finally(() => setLoading(false));
  }, []);

  const availableGenres = useMemo(() => {
    const set = new Set();
    movies.forEach((m) => (m.genres || []).forEach((g) => set.add(g)));
    return ["All", ...Array.from(set).sort()];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = movies.filter((m) => {
      const genreOk =
        selectedGenre === "All" || (m.genres || []).includes(selectedGenre);
      const searchOk =
        !q ||
        `${m.title} ${m.director} ${(m.actors || []).join(" ")} ${(m.genres || []).join(" ")}`
          .toLowerCase()
          .includes(q);
      return genreOk && searchOk;
    });

    if (sortBy === "newest") {
      return [...list].sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));
    }
    if (sortBy === "duration") {
      return [...list].sort((a, b) => (a.duration || 0) - (b.duration || 0));
    }
    return [...list].sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  }, [movies, search, selectedGenre, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <Reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
              Cinema Catalog
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mt-1 flex items-center gap-3">
              <FaFilm className="text-emerald-400" /> Movies Now Showing
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative flex-1 sm:w-72">
              <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, cast, director..."
                className="field-input pl-10"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="field-input sm:w-44"
            >
              <option value="newest">Newest Release</option>
              <option value="duration">Shortest Runtime</option>
              <option value="alpha">Title (A–Z)</option>
            </select>
          </div>
        </div>
      </Reveal>

      {/* Genre Chips */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {availableGenres.map((genre) => (
          <button
            key={genre}
            type="button"
            onClick={() => setSelectedGenre(genre)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer ${
              selectedGenre === genre
                ? "bg-emerald-500 text-emerald-950 shadow-[0_0_18px_rgba(16,185,129,0.45)]"
                : "bg-[#0b120f] border border-emerald-500/20 text-zinc-300 hover:border-emerald-400/50"
            }`}
          >
            {genre}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 rounded-2xl bg-[#0b120f] border border-emerald-500/10 animate-pulse"
            />
          ))}
        </div>
      ) : filteredMovies.length === 0 ? (
        <div className="emerald-card p-12 text-center space-y-3">
          <p className="text-lg font-semibold text-white">No movies found</p>
          <p className="text-sm text-zinc-400">
            Try clearing your genre filter or searching a different keyword.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {filteredMovies.map((movie, idx) => (
            <Reveal key={movie.id} delay={Math.min(idx * 35, 250)}>
              <div
                onClick={() => navigate(`/movie/${movie.id}`)}
                className="emerald-card group overflow-hidden cursor-pointer flex flex-col h-full"
              >
                <div className="relative aspect-[2/3] overflow-hidden bg-zinc-900">
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050807] via-transparent to-transparent opacity-80" />
                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 text-[11px] font-mono text-emerald-300 border border-emerald-500/30">
                    <FaClock className="text-[10px]" /> {movie.duration}m
                  </span>
                </div>
                <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                  <h2 className="font-semibold text-sm text-white group-hover:text-emerald-300 transition line-clamp-1">
                    {movie.title}
                  </h2>
                  <p className="text-xs text-zinc-400 line-clamp-1">
                    {(movie.genres || []).join(" • ")}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      {/* Separate Live TMDB Regional & Global Charts Section */}
      <div className="pt-12 border-t border-emerald-500/15">
        <TmdbChartsSection limit={10} compact />
      </div>
    </div>
  );
};

export default Movies;
