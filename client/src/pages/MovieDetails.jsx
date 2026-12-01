import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaClock,
  FaCommentAlt,
  FaFilm,
  FaPlay,
  FaStar,
  FaTicketAlt,
  FaUserTie,
} from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";
import { Reveal } from "../components/ui/Reveal";

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const toast = useToast();

  const [movie, setMovie] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [tmdbOnline, setTmdbOnline] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setTmdbOnline(null);
    Promise.all([
      fetch(`${process.env.BACKEND}/movies/${id}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${process.env.BACKEND}/movies`).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([movieDoc, allMovies]) => {
        if (!active) return;
        setMovie(movieDoc);
        if (movieDoc?.title) {
          const params = new URLSearchParams({ title: movieDoc.title });
          if (movieDoc.releaseYear) params.set("year", String(movieDoc.releaseYear));
          fetch(`${process.env.BACKEND}/tmdb/reviews?${params.toString()}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((revData) => {
              if (active && revData) setTmdbOnline(revData);
            })
            .catch(() => {});
        }
        if (movieDoc && Array.isArray(allMovies)) {
          const genres = new Set(movieDoc.genres || []);
          const picks = allMovies
            .filter((m) => m.id !== movieDoc.id)
            .map((m) => ({
              ...m,
              overlap: (m.genres || []).filter((g) => genres.has(g)).length,
            }))
            .filter((m) => m.overlap > 0)
            .sort((a, b) => b.overlap - a.overlap)
            .slice(0, 4);
          setSimilar(picks);
        }
      })
      .catch(() => {
        if (active) setMovie(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">Movie not found</h2>
        <button type="button" onClick={() => navigate("/movies")} className="btn-primary">
          Back to Movies
        </button>
      </div>
    );
  }

  const handleBook = () => {
    if (status !== "success") {
      toast.info("Please sign in to select showtimes and seats.");
      navigate("/login", { state: { from: `/movie/${id}` } });
      return;
    }
    navigate("/movie-theatres", {
      state: { movieDetails: movie, bookingType: "movie" },
    });
  };

  return (
    <div className="relative">
      {/* Blurred Ambient Poster Banner */}
      <div className="relative overflow-hidden border-b border-emerald-500/15">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 blur-2xl scale-110"
          style={{ backgroundImage: `url(${movie.poster})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050807] via-[#050807]/85 to-[#050807]/70" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <button
            type="button"
            onClick={() => navigate("/movies")}
            className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-emerald-300 transition cursor-pointer"
          >
            <FaArrowLeft /> All Movies
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4">
              <Reveal>
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="w-full max-w-xs mx-auto md:max-w-none aspect-[2/3] object-cover rounded-2xl border border-emerald-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
                />
              </Reveal>
            </div>

            <div className="md:col-span-8 space-y-6">
              <Reveal delay={80}>
                <div className="flex flex-wrap gap-2">
                  {(movie.genres || []).map((g) => (
                    <span
                      key={g}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    >
                      {g}
                    </span>
                  ))}
                </div>
                <h1 className="text-3xl sm:text-5xl font-bold text-white mt-3">
                  {movie.title}
                </h1>
              </Reveal>

              <Reveal delay={140}>
                <div className="flex flex-wrap gap-6 text-sm text-zinc-300">
                  <span className="inline-flex items-center gap-2">
                    <FaClock className="text-emerald-400" /> {movie.duration} Minutes
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <FaFilm className="text-emerald-400" /> {movie.releaseYear}
                  </span>
                  {movie.director && (
                    <span className="inline-flex items-center gap-2">
                      <FaUserTie className="text-emerald-400" /> Dir. {movie.director}
                    </span>
                  )}
                  {tmdbOnline?.rating > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-400/30 font-semibold">
                      <FaStar className="text-xs" /> {tmdbOnline.rating}/10 TMDB
                      {tmdbOnline.voteCount > 0 ? ` (${tmdbOnline.voteCount})` : ""}
                    </span>
                  )}
                </div>
              </Reveal>

              <Reveal delay={180}>
                <p className="text-zinc-300 leading-relaxed text-base">
                  {movie.description}
                </p>
              </Reveal>

              <Reveal delay={220}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#0b120f]/90 border border-emerald-500/15 text-sm">
                  {movie.writer && (
                    <div>
                      <p className="text-xs font-mono uppercase text-zinc-500">Writer</p>
                      <p className="text-zinc-200 font-medium mt-0.5">{movie.writer}</p>
                    </div>
                  )}
                  {Array.isArray(movie.actors) && movie.actors.length > 0 && (
                    <div>
                      <p className="text-xs font-mono uppercase text-zinc-500">Cast</p>
                      <p className="text-zinc-200 font-medium mt-0.5">
                        {movie.actors.join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              </Reveal>

              <Reveal delay={260}>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleBook}
                    className="btn-primary py-3.5 px-8 text-base"
                  >
                    <FaTicketAlt /> Select Theatre & Showtime
                  </button>
                  {tmdbOnline?.trailerKey && (
                    <a
                      href={`https://www.youtube.com/watch?v=${tmdbOnline.trailerKey}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary py-3.5 px-6 text-sm inline-flex items-center gap-2"
                    >
                      <FaPlay className="text-xs text-emerald-400" /> Watch Trailer
                    </a>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </div>

      {/* Online TMDB Reviews */}
      {tmdbOnline && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
                Online Reception
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-1 flex items-center gap-2">
                <FaCommentAlt className="text-emerald-400 text-base" /> Critic &amp; Audience Reviews
              </h2>
            </div>
            {tmdbOnline.tmdbId && (
              <button
                type="button"
                onClick={() => navigate(`/tmdb/${tmdbOnline.tmdbId}`)}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
              >
                Open Full TMDB Sheet →
              </button>
            )}
          </div>

          {Array.isArray(tmdbOnline.reviews) && tmdbOnline.reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {tmdbOnline.reviews.map((rev) => (
                <div key={rev.id} className="glass-panel p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{rev.author}</span>
                    {rev.rating !== null && rev.rating !== undefined && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 text-xs font-semibold border border-amber-400/25">
                        <FaStar className="text-[10px]" /> {rev.rating}/10
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed line-clamp-6 whitespace-pre-line">
                    {rev.content}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="emerald-card p-5 text-sm text-zinc-400">
              {tmdbOnline.rating > 0
                ? `Rated ★ ${tmdbOnline.rating}/10 on TMDB across ${tmdbOnline.voteCount || 0} votes. No written TMDB reviews yet.`
                : "No written online reviews found on TMDB for this title yet."}
            </div>
          )}
        </section>
      )}

      {/* Similar Movies */}
      {similar.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-xl font-bold text-white mb-5">
            Similar Movies You Might Enjoy
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {similar.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(`/movie/${item.id}`)}
                className="emerald-card group overflow-hidden cursor-pointer"
              >
                <img
                  src={item.poster}
                  alt={item.title}
                  className="w-full aspect-[2/3] object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="p-3">
                  <p className="font-semibold text-sm text-white truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-zinc-400 truncate">
                    {(item.genres || []).slice(0, 2).join(" • ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default MovieDetails;
