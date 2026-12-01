import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaCheckCircle, FaLock, FaTicketAlt } from "react-icons/fa";
import { useToast } from "../context/toast-context";

const TicketSummary = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const { bookingId } = location.state || {};
  const [fetchedBooking, setFetchedBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchBooking = async () => {
      if (!bookingId) {
        setLoading(false);
        return;
      }
      try {
        const response = await fetch(
          `${process.env.BACKEND}/bookings/${bookingId}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("authToken")}`,
            },
          }
        );
        if (response.ok) {
          setFetchedBooking(await response.json());
        }
      } catch {
        setFetchedBooking(null);
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [bookingId]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (!fetchedBooking || !fetchedBooking.details) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">Booking Not Found</h2>
        <p className="text-sm text-zinc-400">
          Your session may have expired or the booking ID is missing.
        </p>
        <button type="button" onClick={() => navigate("/mybookings")} className="btn-primary">
          Go to My Tickets
        </button>
      </div>
    );
  }

  const amount = Number(fetchedBooking.price) || 0;
  const booking_id = fetchedBooking._id || bookingId;
  const details = fetchedBooking.details;

  const handleConfirmFreeEvent = async () => {
    setActionLoading(true);
    try {
      const updateRes = await fetch(
        `${process.env.BACKEND}/eventbooking/${booking_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("authToken")}`,
          },
        }
      );
      const data = await updateRes.json();
      if (!updateRes.ok) {
        throw new Error(data.error || "Failed to confirm free pass");
      }
      toast.success("Pass confirmed! Confirmation email sent.");
      navigate("/mybookings");
    } catch (err) {
      toast.error(err.message || "Confirmation failed");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-emerald-500/15 pb-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Step 3 of 3 • Review & Checkout
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Ticket Summary
            </h1>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-lg">
            <FaTicketAlt />
          </span>
        </div>

        <div className="bg-[#070c0a] border border-emerald-500/15 rounded-2xl p-5 space-y-3 text-sm">
          <h2 className="text-xl font-bold text-white">{details.title}</h2>

          {fetchedBooking.type === "movie" ? (
            <div className="space-y-2 text-zinc-300">
              <p>
                <span className="text-zinc-500">Theatre:</span> {details.theatre}
              </p>
              <p>
                <span className="text-zinc-500">Date & Slot:</span>{" "}
                {details.selectedDate} • {details.slot}
              </p>
              {details.duration && (
                <p>
                  <span className="text-zinc-500">Runtime:</span> {details.duration} min
                </p>
              )}
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <span className="text-zinc-500">Seats:</span>
                {(details.selectedSeats || []).map((seat) => (
                  <span
                    key={seat}
                    className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-xs"
                  >
                    {seat}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-zinc-300">
              <p>
                <span className="text-zinc-500">Venue:</span> {details.venue},{" "}
                {details.city}
              </p>
              <p>
                <span className="text-zinc-500">Schedule:</span>{" "}
                {details.timeframe}
              </p>
              <p>
                <span className="text-zinc-500">Organizer:</span>{" "}
                {details.organizer}
              </p>
              <p>
                <span className="text-zinc-500">Passes:</span>{" "}
                {details.quantity || 1}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-2">
          <div>
            <p className="text-xs font-mono text-zinc-500">BOOKING ID</p>
            <p className="text-xs font-mono text-zinc-300">{booking_id}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-400">Total Payable</p>
            <p className="text-3xl font-bold text-emerald-400">
              {amount > 0 ? `₹${amount}` : "Free"}
            </p>
          </div>
        </div>

        {amount === 0 && fetchedBooking.type === "event" ? (
          <button
            type="button"
            onClick={handleConfirmFreeEvent}
            disabled={actionLoading}
            className="btn-primary w-full py-3.5 text-base"
          >
            <FaCheckCircle />
            {actionLoading ? "Confirming..." : "Confirm Free Pass"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              localStorage.setItem("payment_booking_id", booking_id);
              navigate("/payments", { state: { bookingId: booking_id, amount } });
            }}
            className="btn-primary w-full py-3.5 text-base"
          >
            <FaLock /> Proceed to Secure UPI Payment • ₹{amount}
          </button>
        )}
      </div>
    </div>
  );
};

export default TicketSummary;
