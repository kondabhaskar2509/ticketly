import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaCalendarAlt, FaMapMarkerAlt, FaSearch } from "react-icons/fa";
import { Reveal } from "../components/ui/Reveal";

const Events = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCity, setSelectedCity] = useState("All");
  const [priceFilter, setPriceFilter] = useState("all");

  useEffect(() => {
    fetch(`${process.env.BACKEND}/events`)
      .then((res) => res.json())
      .then((data) => setEvents(Array.isArray(data) ? data : []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  const cities = useMemo(() => {
    const set = new Set();
    events.forEach((e) => {
      if (e.city) set.add(e.city);
    });
    return ["All", ...Array.from(set).sort()];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      const cityOk = selectedCity === "All" || e.city === selectedCity;
      const price = Number(e.price) || 0;
      const priceOk =
        priceFilter === "all" ||
        (priceFilter === "free" && price === 0) ||
        (priceFilter === "paid" && price > 0);
      const searchOk =
        !q ||
        `${e.title} ${e.venue} ${e.city} ${e.type} ${e.organizer}`
          .toLowerCase()
          .includes(q);
      return cityOk && priceOk && searchOk;
    });
  }, [events, search, selectedCity, priceFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <Reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
              Concerts, Fests & Experiences
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mt-1 flex items-center gap-3">
              <FaCalendarAlt className="text-emerald-400" /> Live Shows & Events
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative flex-1 sm:w-72">
              <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shows, venues, organizers..."
                className="field-input pl-10"
              />
            </div>
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              className="field-input sm:w-40"
            >
              <option value="all">All Passes</option>
              <option value="free">Free Entry</option>
              <option value="paid">Paid Tickets</option>
            </select>
          </div>
        </div>
      </Reveal>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {cities.map((city) => (
          <button
            key={city}
            type="button"
            onClick={() => setSelectedCity(city)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer ${
              selectedCity === city
                ? "bg-emerald-500 text-emerald-950 shadow-[0_0_18px_rgba(16,185,129,0.45)]"
                : "bg-[#0b120f] border border-emerald-500/20 text-zinc-300 hover:border-emerald-400/50"
            }`}
          >
            {city}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-2xl bg-[#0b120f] border border-emerald-500/10 animate-pulse"
            />
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="emerald-card p-12 text-center space-y-2">
          <p className="text-lg font-semibold text-white">No events match your filters</p>
          <p className="text-sm text-zinc-400">
            Try switching city or clearing the search query.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredEvents.map((item, idx) => (
            <Reveal key={item.id} delay={Math.min(idx * 40, 250)}>
              <div
                onClick={() => navigate(`/event/${item.id}`)}
                className="emerald-card group overflow-hidden cursor-pointer flex flex-col h-full"
              >
                <div className="relative h-48 overflow-hidden bg-zinc-900">
                  <img
                    src={item.poster}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050807] via-black/20 to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-emerald-500/90 text-emerald-950 text-[11px] font-bold">
                    {Number(item.price) > 0 ? `₹${item.price}` : "Free Entry"}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <p className="text-[11px] font-mono text-emerald-400 uppercase truncate">
                      {item.type}
                    </p>
                    <h2 className="font-semibold text-base text-white group-hover:text-emerald-300 transition line-clamp-1 mt-1">
                      {item.title}
                    </h2>
                  </div>

                  <div className="text-xs text-zinc-400 space-y-1">
                    <p className="flex items-center gap-1.5 truncate">
                      <FaMapMarkerAlt className="text-emerald-400/70 shrink-0" />
                      {item.venue} • {item.city}
                    </p>
                    <p className="text-zinc-500 truncate">{item.timeframe}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
};

export default Events;
