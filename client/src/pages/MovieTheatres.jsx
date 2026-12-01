import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaArrowLeft, FaCalendarAlt, FaClock, FaMapMarkerAlt } from "react-icons/fa";
import { Reveal } from "../components/ui/Reveal";

function getLocalTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const MovieTheatres = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { movieDetails, bookingType } = location.state || {};

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTheatre, setSelectedTheatre] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getLocalTodayString);

  useEffect(() => {
    if (!movieDetails) {
      navigate("/movies", { replace: true });
      return;
    }

    fetch(`${process.env.BACKEND}/venues`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setVenues(list);
        if (list.length > 0) setSelectedTheatre(list[0]);
      })
      .catch(() => setVenues([]))
      .finally(() => setLoading(false));
  }, [movieDetails, navigate]);

  if (!movieDetails) return null;

  const minDate = getLocalTodayString();

  const getFilteredSlots = (slots = []) => {
    if (selectedDate !== getLocalTodayString()) return slots;
    const now = new Date();
    return slots.filter((slot) => {
      const [time, meridian] = slot.split(" ");
      if (!time || !meridian) return true;
      let [hours, minutes] = time.split(":").map(Number);
      if (meridian === "PM" && hours !== 12) hours += 12;
      if (meridian === "AM" && hours === 12) hours = 0;
      const slotDate = new Date(now);
      slotDate.setHours(hours, minutes, 0, 0);
      return slotDate > now;
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <button
        type="button"
        onClick={() => navigate(`/movie/${movieDetails.id}`)}
        className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-emerald-300 transition cursor-pointer"
      >
        <FaArrowLeft /> Back to {movieDetails.title}
      </button>

      <Reveal>
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-500/15 pb-5">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                Step 1 of 3 • Showtime
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                {movieDetails.title}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <FaCalendarAlt className="text-emerald-400" />
              <input
                type="date"
                min={minDate}
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setSelectedSlot(null);
                }}
                className="field-input w-44"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
            </div>
          ) : venues.length === 0 ? (
            <p className="text-center text-zinc-400 py-8">
              No theatres available right now.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-6 space-y-3">
                <p className="field-label">Select Theatre</p>
                {venues.map((theatre) => {
                  const active = selectedTheatre?.name === theatre.name;
                  return (
                    <button
                      key={theatre.id || theatre.name}
                      type="button"
                      onClick={() => {
                        setSelectedTheatre(theatre);
                        setSelectedSlot(null);
                      }}
                      className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                        active
                          ? "bg-emerald-500/15 border-emerald-400 shadow-[0_0_24px_-8px_rgba(16,185,129,0.5)]"
                          : "bg-[#070c0a] border-emerald-500/15 hover:border-emerald-400/40"
                      }`}
                    >
                      <p className="font-semibold text-white">{theatre.name}</p>
                      <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1.5">
                        <FaMapMarkerAlt className="text-emerald-400/70 shrink-0" />
                        {theatre.location}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-6 flex flex-col justify-between bg-[#070c0a] border border-emerald-500/15 rounded-2xl p-5">
                {selectedTheatre ? (
                  <div className="space-y-4">
                    <div>
                      <p className="field-label">Available Showtimes</p>
                      <h3 className="text-lg font-bold text-white">
                        {selectedTheatre.name}
                      </h3>
                      <p className="text-xs text-zinc-400">
                        {selectedTheatre.location}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {getFilteredSlots(selectedTheatre.slots).map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`py-2.5 px-3 rounded-xl border text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                            selectedSlot === slot
                              ? "bg-emerald-500 text-emerald-950 border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.4)]"
                              : "bg-[#0b120f] border-emerald-500/20 text-zinc-200 hover:border-emerald-400/60"
                          }`}
                        >
                          <FaClock className="text-xs" /> {slot}
                        </button>
                      ))}
                    </div>

                    {getFilteredSlots(selectedTheatre.slots).length === 0 && (
                      <p className="text-sm text-zinc-400 py-4 text-center">
                        No remaining showtimes for today. Try selecting tomorrow&apos;s date.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-400">Select a theatre to see slots.</p>
                )}

                <button
                  type="button"
                  disabled={!selectedTheatre || !selectedSlot}
                  onClick={() =>
                    navigate("/theatre-seats", {
                      state: {
                        movieDetails,
                        selectedTheatre,
                        selectedSlot,
                        selectedDate,
                        bookingType: bookingType || "movie",
                      },
                    })
                  }
                  className="btn-primary w-full mt-6 py-3"
                >
                  Continue to Seat Map
                </button>
              </div>
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
};

export default MovieTheatres;
