import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaQrcode, FaRedo, FaTicketAlt, FaTimesCircle } from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";
import TicketPassModal from "../components/ui/TicketPassModal";
import { Reveal } from "../components/ui/Reveal";

const MyBookings = () => {
  const navigate = useNavigate();
  const { activeuser } = useAuth();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");
  const [activePass, setActivePass] = useState(null);

  const loadBookings = useCallback(async () => {
    const email = activeuser || localStorage.getItem("activeUser");
    const authToken = localStorage.getItem("authToken");
    if (!email || !authToken) {
      setBookings([]);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.BACKEND}/bookings/user/${encodeURIComponent(email)}`,
        { headers: { Authorization: `Bearer ${authToken}` } }
      );
      if (!response.ok) throw new Error();
      const data = await response.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [activeuser]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancelPending = async (bookingId) => {
    const ok = await toast.confirm({
      title: "Cancel Pending Booking",
      message: "Release this pending booking? You can always rebook later.",
      confirmText: "Cancel Booking",
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`${process.env.BACKEND}/bookings/${bookingId}/cancel`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });
      if (!res.ok) throw new Error();
      toast.success("Pending booking cancelled");
      loadBookings();
    } catch {
      toast.error("Could not cancel booking");
    }
  };

  const filtered = bookings.filter((b) => {
    if (tab === "ALL") return true;
    return (b.bookingStatus || "PENDING") === tab;
  });

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Customer Wallet
          </p>
          <h1 className="text-3xl font-bold text-white mt-1 flex items-center gap-3">
            <FaTicketAlt className="text-emerald-400" /> My Tickets
          </h1>
        </div>

        <div className="flex gap-2 flex-wrap">
          {["ALL", "PAID", "PENDING", "FAILED"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                tab === t
                  ? "bg-emerald-500 text-emerald-950"
                  : "bg-[#0b120f] border border-emerald-500/20 text-zinc-300 hover:border-emerald-400/50"
              }`}
            >
              {t === "ALL" ? "All" : t === "PAID" ? "Confirmed" : t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="emerald-card p-12 text-center space-y-4">
          <p className="text-lg font-semibold text-white">No bookings in this view</p>
          <p className="text-sm text-zinc-400">
            Explore movies or live shows to book your next experience.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/movies" className="btn-primary">
              Browse Movies
            </Link>
            <Link to="/events" className="btn-secondary">
              Browse Shows
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((booking, idx) => {
            const d = booking.details || {};
            const st = booking.bookingStatus || "PENDING";
            return (
              <Reveal key={booking._id} delay={Math.min(idx * 40, 240)}>
                <div className="emerald-card p-5 flex flex-col justify-between h-full space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          st === "PAID"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : st === "FAILED"
                            ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                            : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {st === "PAID" ? "CONFIRMED" : st}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase bg-white/5 text-zinc-300 border border-white/10">
                        {booking.type}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white line-clamp-1">
                        {d.title || "Booking"}
                      </h3>
                      {booking.type === "movie" ? (
                        <div className="text-xs text-zinc-400 space-y-1 mt-1.5">
                          <p>{d.theatre}</p>
                          <p>
                            {d.selectedDate} • {d.slot}
                          </p>
                          <p className="text-emerald-300 font-mono">
                            Seats: {(d.selectedSeats || []).join(", ")}
                          </p>
                        </div>
                      ) : (
                        <div className="text-xs text-zinc-400 space-y-1 mt-1.5">
                          <p>
                            {d.venue}, {d.city}
                          </p>
                          <p>{d.timeframe}</p>
                          <p className="text-emerald-300 font-mono">
                            Passes: {d.quantity || 1}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-emerald-500/15 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">
                        {new Date(booking.createdAt).toLocaleDateString()}
                      </span>
                      <span className="text-lg font-bold text-emerald-400">
                        {Number(booking.price) > 0 ? `₹${booking.price}` : "Free"}
                      </span>
                    </div>

                    {st === "PAID" && (
                      <button
                        type="button"
                        onClick={() => setActivePass(booking)}
                        className="btn-primary w-full py-2 text-xs"
                      >
                        <FaQrcode /> View QR E-Ticket
                      </button>
                    )}

                    {st === "PENDING" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            localStorage.setItem("payment_booking_id", booking._id);
                            navigate("/ticket-summary", {
                              state: { bookingId: booking._id },
                            });
                          }}
                          className="btn-primary flex-1 py-2 text-xs"
                        >
                          <FaRedo /> Resume
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelPending(booking._id)}
                          className="btn-danger py-2 px-3 text-xs"
                        >
                          <FaTimesCircle />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}

      {activePass && (
        <TicketPassModal booking={activePass} onClose={() => setActivePass(null)} />
      )}
    </div>
  );
};

export default MyBookings;
