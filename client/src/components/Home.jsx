import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBolt,
  FaCalendarAlt,
  FaCheckCircle,
  FaFilm,
  FaHandshake,
  FaQrcode,
  FaRobot,
  FaSearch,
  FaShieldAlt,
} from "react-icons/fa";
import { Reveal } from "./ui/Reveal";
import TmdbChartsSection from "./TmdbChartsSection";

const Home = ({ onOpenAi }) => {
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [events, setEvents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      try {
        const [mRes, eRes] = await Promise.all([
          fetch(`${process.env.BACKEND}/movies`),
          fetch(`${process.env.BACKEND}/events`),
        ]);
        const [mData, eData] = await Promise.all([
          mRes.ok ? mRes.json() : [],
          eRes.ok ? eRes.json() : [],
        ]);
        if (active) {
          setMovies(Array.isArray(mData) ? mData : []);
          setEvents(Array.isArray(eData) ? eData : []);
        }
      } catch {
        if (active) {
          setMovies([]);
          setEvents([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const filteredMovies = movies.filter((m) =>
    !searchQuery.trim()
      ? true
      : `${m.title} ${(m.genres || []).join(" ")} ${m.director}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
  );

  const filteredEvents = events.filter((e) =>
    !searchQuery.trim()
      ? true
      : `${e.title} ${e.city} ${e.venue} ${e.type}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-grid-emerald border-b border-emerald-500/15">
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] h-[420px] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 w-[380px] h-[260px] rounded-full bg-teal-500/10 blur-[100px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 relative z-10">
          <Reveal>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SEAT LOCKS • INSTANT UPI • DIGITAL QR PASSES
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <Reveal delay={80}>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
                  Book <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300">Cinema & Live Shows</span> without the friction.
                </h1>
              </Reveal>

              <Reveal delay={160}>
                <p className="text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
                  Discover blockbusters, indie concerts, and campus festivals in one dark-mode experience. Pick exact seats with live WebSocket holds, pay via Cashfree UPI, and walk right in with a verified QR ticket.
                </p>
              </Reveal>

              {/* Unified Search Bar */}
              <Reveal delay={220}>
                <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
                  <div className="relative flex-1">
                    <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-400/70" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search movies, genres, cities, or concerts..."
                      className="field-input pl-11 py-3.5 text-sm bg-[#0b120f]/95"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAi}
                    className="btn-primary py-3.5 px-6 shrink-0"
                  >
                    <FaRobot /> Chat with Poppy
                  </button>
                </div>
              </Reveal>

              <Reveal delay={280}>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate("/movies")}
                    className="btn-secondary text-xs sm:text-sm"
                  >
                    <FaFilm className="text-emerald-400" /> Explore Movies ({movies.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/events")}
                    className="btn-secondary text-xs sm:text-sm"
                  >
                    <FaCalendarAlt className="text-emerald-400" /> Live Shows & Events ({events.length})
                  </button>
                </div>
              </Reveal>
            </div>

            {/* Hero Feature Card */}
            <div className="lg:col-span-5">
              <Reveal delay={180} direction="left">
                <div className="glass-panel rounded-3xl p-6 space-y-5 animate-float-slow">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                      Platform Architecture
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Real-Time Ready
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 rounded-2xl bg-[#070c0a] border border-emerald-500/15">
                      <FaBolt className="text-emerald-400 text-lg mb-2" />
                      <p className="text-xl font-bold text-white">{movies.length}</p>
                      <p className="text-xs text-zinc-400">Now Showing</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#070c0a] border border-emerald-500/15">
                      <FaCalendarAlt className="text-emerald-400 text-lg mb-2" />
                      <p className="text-xl font-bold text-white">{events.length}</p>
                      <p className="text-xs text-zinc-400">Live Events</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#070c0a] border border-emerald-500/15">
                      <FaQrcode className="text-emerald-400 text-lg mb-2" />
                      <p className="text-sm font-bold text-white">QR Gate Pass</p>
                      <p className="text-xs text-zinc-400">Instant check-in</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#070c0a] border border-emerald-500/15">
                      <FaShieldAlt className="text-emerald-400 text-lg mb-2" />
                      <p className="text-sm font-bold text-white">10m Seat Hold</p>
                      <p className="text-xs text-zinc-400">Zero double-booking</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Movies */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <Reveal>
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
                Now Playing
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Featured Movies
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/movies")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              View all <FaArrowRight className="text-xs" />
            </button>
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
        ) : filteredMovies.length === 0 ? (
          <div className="emerald-card p-8 text-center text-zinc-400">
            No movies matched your search.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
            {filteredMovies.slice(0, 10).map((movie, idx) => (
              <Reveal key={movie.id} delay={Math.min(idx * 50, 300)}>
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
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[11px] font-mono text-emerald-300 border border-emerald-500/30">
                      {movie.releaseYear}
                    </span>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <h3 className="font-semibold text-sm text-white group-hover:text-emerald-300 transition line-clamp-1">
                      {movie.title}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 line-clamp-1">
                      {(movie.genres || []).slice(0, 2).join(" • ")} • {movie.duration}m
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Separate Live TMDB Section: South Indian, Hindi & Popular English */}
      <TmdbChartsSection limit={10} />

      {/* Featured Events & Live Shows */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16">
        <Reveal>
          <div className="flex items-end justify-between mb-6 gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
                On Stage & Campus
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Concerts & Live Experiences
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/events")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              View all <FaArrowRight className="text-xs" />
            </button>
          </div>
        </Reveal>

        {!loading && filteredEvents.length === 0 ? (
          <div className="emerald-card p-8 text-center text-zinc-400">
            No live shows matched your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredEvents.slice(0, 8).map((ev, idx) => (
              <Reveal key={ev.id} delay={Math.min(idx * 50, 250)}>
                <div
                  onClick={() => navigate(`/event/${ev.id}`)}
                  className="emerald-card group overflow-hidden cursor-pointer flex flex-col h-full"
                >
                  <div className="relative h-48 overflow-hidden bg-zinc-900">
                    <img
                      src={ev.poster}
                      alt={ev.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050807] via-black/20 to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-emerald-500/90 text-emerald-950 text-[11px] font-bold">
                      {Number(ev.price) > 0 ? `₹${ev.price}` : "Free Entry"}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <p className="text-[11px] font-mono text-emerald-400 uppercase">
                        {ev.city} • {ev.type}
                      </p>
                      <h3 className="font-semibold text-base text-white group-hover:text-emerald-300 transition line-clamp-1 mt-1">
                        {ev.title}
                      </h3>
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-1">
                      {ev.venue} • {ev.timeframe}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Scroll-Reveal Value Props & Partner CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-20">
        <Reveal>
          <div className="glass-panel rounded-3xl p-8 sm:p-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: FaCheckCircle,
                title: "Live Seat Synchronization",
                desc: "Socket.io room locks hold your seats for 10 minutes while you complete UPI checkout so nobody steals your row.",
              },
              {
                icon: FaRobot,
                title: "AI Best-Seat & Concierge",
                desc: "Find movies or shows by mood, runtime, or budget—and auto-pick the best centered seats in a single click.",
              },
              {
                icon: FaHandshake,
                title: "Partner & Owner Portal",
                desc: "Venue owners and fest organizers can publish shows, track revenue, and validate QR passes right at the entry gate.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Icon />
                  </div>
                  <h3 className="font-bold text-white text-lg">{item.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </Reveal>
      </section>
    </div>
  );
};

export default Home;
