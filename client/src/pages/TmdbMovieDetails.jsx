import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaClock,
  FaCommentAlt,
  FaFilm,
  FaGlobeAsia,
  FaPlay,
  FaStar,
  FaTicketAlt,
  FaUserTie,
} from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";
import { Reveal } from "../components/ui/Reveal";

const TmdbMovieDetails = () => {
  const { tmdbId } = useParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const toast = useToast();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`${process.env.BACKEND}/tmdb/movie/${tmdbId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setMovie(data);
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
  }, [tmdbId]);

  const handleBookTickets = async () => {
    if (!movie) return;
    if (status !== "success") {
      toast.info("Please sign in to choose a theatre and book seats.");
      navigate("/login", { state: { from: `/tmdb/${tmdbId}` } });
      return;
    }

    const token = localStorage.getItem("authToken");
    setBooking(true);
    try {
      const res = await fetch(`${process.env.BACKEND}/tmdb/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tmdbId: movie.tmdbId }),
      });
      const data = await res.json();
      if (!res.ok || !data.movie) {
        throw new Error(data.error || "Unable to prepare showtime booking");
      }
      navigate("/movie-theatres", {
        state: { movieDetails: data.movie, bookingType: "movie" },
      });
    } catch (err) {
      toast.error(err.message || "Failed to start booking");
    } finally {
      setBooking(false);
    }
  };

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
        <h2 className="text-2xl font-bold text-white">TMDB movie not found</h2>
        <button type="button" onClick={() => navigate("/movies")} className="btn-primary">
          Back to Movies
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Ambient Hero */}
      <div className="relative overflow-hidden border-b border-emerald-500/15">
        {(movie.backdrop || movie.poster) && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-25 blur-xl scale-105"
            style={{ backgroundImage: `url(${movie.backdrop || movie.poster})` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050807] via-[#050807]/85 to-[#050807]/70" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-emerald-300 transition cursor-pointer"
          >
            <FaArrowLeft /> Back
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4">
              <Reveal>
                {movie.poster ? (
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    className="w-full max-w-xs mx-auto md:max-w-none aspect-[2/3] object-cover rounded-2xl border border-emerald-500/30 shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
                  />
                ) : (
                  <div className="w-full aspect-[2/3] rounded-2xl bg-[#0b120f] border border-emerald-500/20 flex items-center justify-center text-zinc-500">
                    No Poster Available
                  </div>
                )}
              </Reveal>
            </div>

            <div className="md:col-span-8 space-y-5">
              <Reveal delay={60}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <FaGlobeAsia /> {movie.language} • Live TMDB
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                    <FaStar /> {movie.rating > 0 ? `${movie.rating}/10` : "Not Rated"}
                    {movie.voteCount > 0 ? ` (${movie.voteCount} votes)` : ""}
                  </span>
                  {(movie.genres || []).map((g) => (
                    <span
                      key={g}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-white/5 text-zinc-300 border border-white/10"
                    >
                      {g}
                    </span>
                  ))}
                </div>
                <h1 className="text-3xl sm:text-5xl font-bold text-white mt-3">
                  {movie.title}
                </h1>
                {movie.tagline && (
                  <p className="text-sm italic text-emerald-300/90 mt-1">
                    &ldquo;{movie.tagline}&rdquo;
                  </p>
                )}
              </Reveal>

              <Reveal delay={120}>
                <div className="flex flex-wrap gap-6 text-sm text-zinc-300">
                  <span className="inline-flex items-center gap-2">
                    <FaClock className="text-emerald-400" /> {movie.duration} Minutes
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <FaFilm className="text-emerald-400" /> {movie.releaseDate || movie.releaseYear}
                  </span>
                  {movie.director && (
                    <span className="inline-flex items-center gap-2">
                      <FaUserTie className="text-emerald-400" /> Dir. {movie.director}
                    </span>
                  )}
                </div>
              </Reveal>

              <Reveal delay={160}>
                <p className="text-zinc-300 leading-relaxed text-base">
                  {movie.description}
                </p>
              </Reveal>

              {Array.isArray(movie.actors) && movie.actors.length > 0 && (
                <Reveal delay={200}>
                  <div className="p-4 rounded-2xl bg-[#0b120f]/90 border border-emerald-500/15 space-y-2.5">
                    <p className="text-xs font-mono uppercase text-zinc-500">Top Cast</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {movie.actors.map((actor) => (
                        <div key={actor.name} className="flex items-center gap-2.5">
                          {actor.profile ? (
                            <img
                              src={actor.profile}
                              alt={actor.name}
                              className="w-9 h-9 rounded-full object-cover border border-emerald-500/30 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {actor.name}
                            </p>
                            {actor.character && (
                              <p className="text-[11px] text-zinc-400 truncate">
                                {actor.character}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              )}

              <Reveal delay={240}>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={booking}
                    onClick={handleBookTickets}
                    className="btn-primary py-3.5 px-8 text-base disabled:opacity-60"
                  >
                    <FaTicketAlt /> {booking ? "Preparing Showtimes..." : "Book Tickets"}
                  </button>
                  {movie.trailerKey && (
                    <a
                      href={`https://www.youtube.com/watch?v=${movie.trailerKey}`}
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

      {/* Online Critic & Audience Reviews */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
              Verified TMDB Community Feed
            </p>
            <h2 className="text-2xl font-bold text-white mt-1 flex items-center gap-2">
              <FaCommentAlt className="text-emerald-400 text-lg" /> Online Reviews
            </h2>
          </div>
          {movie.rating > 0 && (
            <span className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-300 text-sm font-semibold">
              ★ {movie.rating}/10 Average
            </span>
          )}
        </div>

        {Array.isArray(movie.reviews) && movie.reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {movie.reviews.map((rev) => (
              <div key={rev.id} className="glass-panel p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-white text-sm">{rev.author}</h3>
                    {rev.createdAt && (
                      <p className="text-[11px] font-mono text-zinc-500">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  {rev.rating !== null && rev.rating !== undefined && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-xs font-semibold border border-amber-400/25">
                      <FaStar className="text-[10px]" /> {rev.rating}/10
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                  {rev.content}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="emerald-card p-6 text-sm text-zinc-400">
            No written critic reviews are posted on TMDB yet for this title (TMDB rating:{" "}
            <strong className="text-white">
              {movie.rating > 0 ? `${movie.rating}/10` : "Not Rated"}
            </strong>
            ). You can ask Poppy in <strong className="text-emerald-300">Online Mode</strong> for instant plot &amp; reception highlights!
          </div>
        )}
      </section>
    </div>
  );
};

export default TmdbMovieDetails;

