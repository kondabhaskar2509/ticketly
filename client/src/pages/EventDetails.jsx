import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaTicketAlt,
  FaUserFriends,
} from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";
import { Reveal } from "../components/ui/Reveal";

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`${process.env.BACKEND}/events/${id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setEvent(data))
      .catch(() => setEvent(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">Event not found</h2>
        <button type="button" onClick={() => navigate("/events")} className="btn-primary">
          Back to Shows & Events
        </button>
      </div>
    );
  }

  const unitPrice = Math.max(0, Number(event.price) || 0);
  const totalAmount = unitPrice * quantity;

  const handleBookTicket = async () => {
    const authToken = localStorage.getItem("authToken");
    if (status !== "success" || !authToken) {
      toast.info("Please sign in to reserve passes.");
      navigate("/login", { state: { from: `/event/${id}` } });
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
          type: "event",
          details: {
            eventId: event.id,
            title: event.title,
            quantity,
          },
          date: new Date().toISOString(),
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.bookingId) {
        throw new Error(data.error || "Failed to create booking");
      }

      navigate("/ticket-summary", {
        state: { bookingId: data.bookingId },
      });
    } catch (error) {
      toast.error(error.message || "Could not create event booking");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      <div className="relative border-b border-emerald-500/15">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 blur-2xl scale-110"
          style={{ backgroundImage: `url(${event.poster})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050807] via-[#050807]/85 to-[#050807]/70" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <button
            type="button"
            onClick={() => navigate("/events")}
            className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-emerald-300 transition cursor-pointer"
          >
            <FaArrowLeft /> All Shows & Events
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <Reveal>
                <img
                  src={event.poster}
                  alt={event.title}
                  className="w-full max-h-[460px] object-cover rounded-2xl border border-emerald-500/30 shadow-2xl"
                />
              </Reveal>
            </div>

            <div className="md:col-span-7 space-y-6">
              <Reveal delay={80}>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {event.type}
                </span>
                <h1 className="text-3xl sm:text-5xl font-bold text-white mt-3">
                  {event.title}
                </h1>
              </Reveal>

              <Reveal delay={140}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#0b120f]/90 border border-emerald-500/15 text-sm">
                  <div className="flex items-start gap-2.5">
                    <FaMapMarkerAlt className="text-emerald-400 mt-1 shrink-0" />
                    <div>
                      <p className="text-xs font-mono uppercase text-zinc-500">Venue</p>
                      <p className="text-zinc-200 font-medium">
                        {event.venue}, {event.city}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <FaCalendarAlt className="text-emerald-400 mt-1 shrink-0" />
                    <div>
                      <p className="text-xs font-mono uppercase text-zinc-500">Schedule</p>
                      <p className="text-zinc-200 font-medium">{event.timeframe}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 sm:col-span-2">
                    <FaUserFriends className="text-emerald-400 mt-1 shrink-0" />
                    <div>
                      <p className="text-xs font-mono uppercase text-zinc-500">Organizer</p>
                      <p className="text-zinc-200 font-medium">{event.organizer}</p>
                    </div>
                  </div>
                </div>
              </Reveal>

              <Reveal delay={180}>
                <p className="text-zinc-300 leading-relaxed">{event.description}</p>
              </Reveal>

              <Reveal delay={220}>
                <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="text-xs font-mono uppercase text-zinc-400">
                        Passes
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="w-8 h-8 rounded-lg bg-white/5 border border-emerald-500/25 text-white hover:bg-emerald-500/15 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-8 text-center font-bold text-white">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                          className="w-8 h-8 rounded-lg bg-white/5 border border-emerald-500/25 text-white hover:bg-emerald-500/15 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="border-l border-emerald-500/20 pl-4">
                      <p className="text-xs font-mono uppercase text-zinc-400">
                        Total
                      </p>
                      <p className="text-2xl font-bold text-emerald-400">
                        {totalAmount > 0 ? `₹${totalAmount}` : "Free"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleBookTicket}
                    disabled={submitting}
                    className="btn-primary py-3 px-7 text-base"
                  >
                    <FaTicketAlt />
                    {submitting
                      ? "Reserving..."
                      : totalAmount > 0
                      ? `Continue • ₹${totalAmount}`
                      : "Reserve Free Pass"}
                  </button>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
