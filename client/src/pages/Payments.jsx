import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaLock, FaShieldAlt } from "react-icons/fa";
import { useToast } from "../context/toast-context";

const Payments = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const stateBookingId = location.state?.bookingId;
  const bookingId = stateBookingId || localStorage.getItem("payment_booking_id");
  const amount = location.state?.amount;

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!bookingId) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">No Pending Checkout</h2>
        <button type="button" onClick={() => navigate("/mybookings")} className="btn-primary">
          View My Tickets
        </button>
      </div>
    );
  }

  const handlePayNow = async () => {
    setError("");
    setLoading(true);
    try {
      const authToken = localStorage.getItem("authToken");
      if (!authToken) {
        toast.info("Please sign in to complete payment.");
        navigate("/login");
        return;
      }

      localStorage.setItem("payment_booking_id", bookingId);

      const response = await fetch(
        `${process.env.BACKEND}/create-payment-link`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ bookingId }),
        }
      );

      const data = await response.json();
      if (!response.ok || !data.link_url) {
        throw new Error(data.error || "Failed to initialize Cashfree payment");
      }

      window.location.href = data.link_url;
    } catch (err) {
      setError(err.message || "Payment initialization failed");
      toast.error(err.message || "Payment initialization failed");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
      <div className="glass-panel rounded-3xl p-8 space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <FaShieldAlt className="text-xl" />
          </span>
          <div>
            <p className="text-xs font-mono uppercase text-emerald-400">
              Cashfree PG Sandbox
            </p>
            <h1 className="text-2xl font-bold text-white">Complete Payment</h1>
          </div>
        </div>

        <div className="bg-[#070c0a] border border-emerald-500/15 rounded-2xl p-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Booking Reference</span>
            <span className="font-mono text-xs text-zinc-200">{bookingId}</span>
          </div>
          {amount !== undefined && (
            <div className="flex justify-between items-center pt-2 border-t border-white/5">
              <span className="text-zinc-400">Amount</span>
              <span className="text-2xl font-bold text-emerald-400">
                ₹{amount}
              </span>
            </div>
          )}
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          Final amount is verified directly on the server before creating your
          signed Cashfree UPI checkout link.
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handlePayNow}
          disabled={loading}
          className="btn-primary w-full py-3.5 text-base"
        >
          <FaLock />
          {loading ? "Redirecting to Cashfree..." : "Pay Securely with UPI"}
        </button>
      </div>
    </div>
  );
};

export default Payments;
