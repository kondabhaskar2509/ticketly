import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import io from "socket.io-client";
import { FaArrowLeft, FaClock, FaRobot, FaTicketAlt } from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";

const CATEGORIES = [
  { name: "Recliner", startRow: 0, endRow: 2, price: 250 },
  { name: "Balcony", startRow: 3, endRow: 11, price: 180 },
  { name: "Lower Class", startRow: 12, endRow: 14, price: 130 },
];

const ROWS = 15;
const COLS = 12;

const buildShowKey = ({ movieId, title, theatre, date, slot }) => {
  const clean = (v) =>
    String(v || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
  return `${clean(movieId || title)}__${clean(theatre)}__${clean(date)}__${clean(
    slot
  )}`;
};

const getSeatCategory = (row) =>
  CATEGORIES.find((cat) => row >= cat.startRow && row <= cat.endRow) || null;

const toAlphaSeat = (seatKey) => {
  const [row, col] = seatKey.split("-").map(Number);
  return `${String.fromCharCode(65 + row)}${col + 1}`;
};

const TheatreSeats = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    movieDetails,
    selectedTheatre,
    selectedSlot,
    bookingType,
    selectedDate,
  } = location.state || {};
  const { user, activeuser } = useAuth();
  const toast = useToast();

  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [heldByOthers, setHeldByOthers] = useState([]);
  const [socket, setSocket] = useState(null);
  const [aiCount, setAiCount] = useState(2);
  const [aiPreference, setAiPreference] = useState("balanced");
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [holdSeconds, setHoldSeconds] = useState(600);

  const userEmail = user?.email || activeuser || localStorage.getItem("activeUser") || "";

  const showKey = useMemo(() => {
    if (!movieDetails || !selectedTheatre || !selectedSlot || !selectedDate) {
      return "";
    }
    return buildShowKey({
      movieId: movieDetails.id,
      title: movieDetails.title,
      theatre: selectedTheatre.name,
      date: selectedDate,
      slot: selectedSlot,
    });
  }, [movieDetails, selectedTheatre, selectedSlot, selectedDate]);

  useEffect(() => {
    if (!showKey) {
      navigate("/movies", { replace: true });
    }
  }, [showKey, navigate]);

  // Fetch permanently booked seats and join live Socket.io room
  useEffect(() => {
    if (!showKey) return;

    fetch(`${process.env.BACKEND}/seats?showKey=${encodeURIComponent(showKey)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setBookedSeats(data.bookedSeats || []);
          const others = (data.heldSeats || [])
            .filter(
              (h) =>
                !h.holderEmail ||
                h.holderEmail.toLowerCase() !== userEmail.toLowerCase()
            )
            .map((h) => h.seat);
          setHeldByOthers(others);
        }
      })
      .catch(() => {});

    const backendUrl = process.env.BACKEND || "http://localhost:5000";
    const newSocket = io(backendUrl, { transports: ["websocket", "polling"] });
    setSocket(newSocket);

    newSocket.emit("join_show", { showKey });

    newSocket.on("seats_updated", (payload) => {
      if (payload?.showKey !== showKey) return;
      const others = (payload.heldSeats || [])
        .filter((h) => h.socketId !== newSocket.id)
        .map((h) => h.seat);
      setHeldByOthers(others);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [showKey, userEmail]);

  // Broadcast current seat selection as a live hold
  useEffect(() => {
    if (!socket || !showKey) return;
    socket.emit("hold_seats", {
      showKey,
      seats: selectedSeats.map(toAlphaSeat),
      userEmail,
    });
  }, [selectedSeats, socket, showKey, userEmail]);

  // 10-minute hold countdown timer when seats are selected
  useEffect(() => {
    if (selectedSeats.length === 0) {
      setHoldSeconds(600);
      return;
    }
    const timer = setInterval(() => {
      setHoldSeconds((prev) => {
        if (prev <= 1) {
          setSelectedSeats([]);
          toast.info("Seat hold expired after 10 minutes. Please reselect.");
          return 600;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedSeats.length, toast]);

  const { categoryCounts, totalPrice } = useMemo(() => {
    const counts = { Recliner: 0, Balcony: 0, "Lower Class": 0 };
    let total = 0;
    selectedSeats.forEach((seatKey) => {
      const [row] = seatKey.split("-").map(Number);
      const cat = getSeatCategory(row);
      if (cat) {
        counts[cat.name] += 1;
        total += cat.price;
      }
    });
    return { categoryCounts: counts, totalPrice: total };
  }, [selectedSeats]);

  if (!showKey) return null;

  const toggleSeat = (seatKey) => {
    const label = toAlphaSeat(seatKey);
    if (bookedSeats.includes(label) || heldByOthers.includes(label)) return;

    setSelectedSeats((prev) =>
      prev.includes(seatKey)
        ? prev.filter((s) => s !== seatKey)
        : prev.length >= 8
        ? (toast.info("Maximum 8 seats per booking."), prev)
        : [...prev, seatKey]
    );
  };

  const handleAiBestSeats = async () => {
    setAiLoading(true);
    try {
      const res = await fetch(`${process.env.BACKEND}/ai/best-seats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showKey,
          count: aiCount,
          preference: aiPreference,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not find matching seats");
      }
      setSelectedSeats(data.seatKeys || []);
      toast.success(data.reason || `Selected ${data.seatLabels?.join(", ")}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleConfirmSeats = async () => {
    const authToken = localStorage.getItem("authToken");
    if (!authToken) {
      toast.info("Please sign in to book tickets.");
      navigate("/login");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${process.env.BACKEND}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          type: bookingType || "movie",
          details: {
            movieId: movieDetails.id,
            title: movieDetails.title,
            theatre: selectedTheatre.name,
            slot: selectedSlot,
            selectedDate,
            selectedSeats: selectedSeats.map(toAlphaSeat),
            duration: movieDetails.duration,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to create booking");
      }

      navigate("/ticket-summary", {
        state: { bookingId: data.bookingId },
      });
    } catch (error) {
      toast.error(error.message || "Seat reservation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 pb-32">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-emerald-300 cursor-pointer"
        >
          <FaArrowLeft /> Change Showtime
        </button>

        {selectedSeats.length > 0 && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono">
            <FaClock /> Live Hold: {formatTimer(holdSeconds)}
          </div>
        )}
      </div>

      {/* Movie + AI Best Seat Bar */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase text-emerald-400">
            Step 2 of 3 • Seat Map
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            {movieDetails.title}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            {selectedTheatre.name} • {selectedDate} • {selectedSlot}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-[#070c0a] border border-emerald-500/20 rounded-xl p-2.5">
          <FaRobot className="text-emerald-400 ml-1" />
          <select
            value={aiCount}
            onChange={(e) => setAiCount(Number(e.target.value))}
            className="bg-transparent text-xs text-white border border-emerald-500/20 rounded-lg px-2 py-1.5 focus:outline-none"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n} className="bg-[#0b120f]">
                {n} Seat{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
          <select
            value={aiPreference}
            onChange={(e) => setAiPreference(e.target.value)}
            className="bg-transparent text-xs text-white border border-emerald-500/20 rounded-lg px-2 py-1.5 focus:outline-none"
          >
            <option value="balanced" className="bg-[#0b120f]">
              Best Center View
            </option>
            <option value="recliner" className="bg-[#0b120f]">
              Recliner VIP
            </option>
            <option value="budget" className="bg-[#0b120f]">
              Budget Friendly
            </option>
          </select>
          <button
            type="button"
            onClick={handleAiBestSeats}
            disabled={aiLoading}
            className="btn-primary py-1.5 px-3 text-xs"
          >
            {aiLoading ? "Picking..." : "AI Pick Seats"}
          </button>
        </div>
      </div>

      {/* Screen + Seat Grid */}
      <div className="glass-panel rounded-3xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-col items-center">
          <div className="w-4/5 max-w-lg h-3 rounded-t-full bg-gradient-to-r from-emerald-500/10 via-emerald-400 to-emerald-500/10 shadow-[0_8px_28px_rgba(16,185,129,0.55)]" />
          <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-emerald-300/80 mt-2">
            All Eyes This Way • Screen
          </p>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[560px] flex flex-col items-center gap-2">
            {Array.from({ length: ROWS }, (_, r) => {
              const rowLabel = String.fromCharCode(65 + r);
              const cat = getSeatCategory(r);
              const isCategoryStart =
                CATEGORIES.some((c) => c.startRow === r);

              return (
                <React.Fragment key={rowLabel}>
                  {isCategoryStart && (
                    <div className="w-full max-w-xl text-left text-[11px] font-mono uppercase tracking-wider text-emerald-400/80 pt-3 pb-1 border-b border-emerald-500/10">
                      {cat.name} • ₹{cat.price}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 text-xs font-mono text-zinc-500 text-center">
                      {rowLabel}
                    </span>
                    {Array.from({ length: COLS }, (_, c) => {
                      const seatKey = `${r}-${c}`;
                      const label = `${rowLabel}${c + 1}`;
                      const isBooked = bookedSeats.includes(label);
                      const isHeld = heldByOthers.includes(label);
                      const isSelected = selectedSeats.includes(seatKey);

                      const styleClass = isBooked
                        ? "bg-rose-950/70 border-rose-500/40 text-rose-400/70 cursor-not-allowed"
                        : isHeld
                        ? "bg-amber-500/20 border-amber-400/50 text-amber-300 cursor-not-allowed"
                        : isSelected
                        ? "bg-emerald-500 border-emerald-300 text-emerald-950 font-bold shadow-[0_0_14px_rgba(16,185,129,0.6)]"
                        : "bg-[#0e1713] border-emerald-500/25 text-zinc-300 hover:border-emerald-400 hover:bg-emerald-500/15 cursor-pointer";

                      return (
                        <React.Fragment key={seatKey}>
                          {c === 6 && <div className="w-5" />}
                          <button
                            type="button"
                            disabled={isBooked || isHeld}
                            onClick={() => toggleSeat(seatKey)}
                            title={`${label} • ${cat?.name} • ₹${cat?.price}`}
                            className={`w-8 h-8 rounded-lg border text-[11px] font-mono transition ${styleClass}`}
                          >
                            {c + 1}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap justify-center gap-5 pt-3 border-t border-emerald-500/15 text-xs text-zinc-300">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-[#0e1713] border border-emerald-500/30" />
            Available
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-emerald-500" />
            Selected
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-amber-500/30 border border-amber-400/50" />
            Held by another user
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-rose-950/80 border border-rose-500/40" />
            Booked
          </div>
        </div>
      </div>

      {/* Sticky Bottom Summary */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-4xl z-40">
        <div className="glass-panel rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-emerald-500/30">
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase text-emerald-400">
              {selectedSeats.length > 0
                ? `${selectedSeats.length} Seat${selectedSeats.length > 1 ? "s" : ""}: ${selectedSeats
                    .map(toAlphaSeat)
                    .join(", ")}`
                : "Select seats on the map"}
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-zinc-400">
              {Object.entries(categoryCounts).map(
                ([cat, count]) =>
                  count > 0 && (
                    <span
                      key={cat}
                      className="px-2 py-0.5 rounded bg-white/5 border border-white/10"
                    >
                      {cat}: {count}
                    </span>
                  )
              )}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4">
            <div className="text-right">
              <p className="text-xs text-zinc-400">Total</p>
              <p className="text-2xl font-bold text-white">₹{totalPrice}</p>
            </div>
            <button
              type="button"
              disabled={selectedSeats.length === 0 || submitting}
              onClick={handleConfirmSeats}
              className="btn-primary py-3 px-6"
            >
              <FaTicketAlt />
              {submitting ? "Locking..." : `Proceed • ₹${totalPrice}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TheatreSeats;
