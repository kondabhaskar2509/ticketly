import { useCallback, useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FaCheckCircle, FaClock, FaRedo, FaTimesCircle } from "react-icons/fa";

const PaymentStatus = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusState, setStatusState] = useState("PENDING");
  const [lastAttemptStatus, setLastAttemptStatus] = useState(null);
  const [message, setMessage] = useState("Verifying transaction with Cashfree...");

  const queryBookingId = new URLSearchParams(location.search).get("bookingId");
  const bookingId = queryBookingId || localStorage.getItem("payment_booking_id");

  const checkStatusOnce = useCallback(async () => {
    const authToken = localStorage.getItem("authToken");
    if (!bookingId || !authToken) {
      navigate("/", { replace: true });
      return "STOP";
    }

    const updRes = await fetch(
      `${process.env.BACKEND}/updatestatus/${bookingId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
      }
    );
    const updData = updRes.ok ? await updRes.json() : {};
    if (updData.lastAttemptStatus) {
      setLastAttemptStatus(updData.lastAttemptStatus);
    }

    const res = await fetch(
      `${process.env.BACKEND}/payments/booking/${bookingId}`,
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    if (!res.ok) throw new Error("Failed to fetch payment details");
    const data = await res.json();
    setPaymentDetails(data);
    setStatusState(data.paymentStatus || "PENDING");

    if (data.paymentStatus === "PAID") {
      setMessage("Your tickets are confirmed and emailed to you.");
      localStorage.removeItem("payment_booking_id");
      return "PAID";
    }
    if (data.paymentStatus === "FAILED") {
      setMessage("This payment link expired or failed.");
      localStorage.removeItem("payment_booking_id");
      return "FAILED";
    }
    setMessage(
      "Payment is still pending with Cashfree. You can retry payment or check again."
    );
    return "PENDING";
  }, [bookingId, navigate]);

  useEffect(() => {
    let cancelled = false;
    let timer = null;

    const verifyWithRetry = async (attempt = 0) => {
      try {
        const result = await checkStatusOnce();
        if (cancelled) return;
        if (result === "PENDING" && attempt < 3) {
          timer = setTimeout(() => verifyWithRetry(attempt + 1), 2000);
          return;
        }
        setLoading(false);
      } catch {
        if (!cancelled) {
          setStatusState("ERROR");
          setMessage("Unable to verify payment right now.");
          setLoading(false);
        }
      }
    };

    verifyWithRetry(0);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [checkStatusOnce]);

  const handleManualRecheck = async () => {
    setLoading(true);
    try {
      await checkStatusOnce();
    } catch {
      setStatusState("ERROR");
      setMessage("Unable to verify payment right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4">
      <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center space-y-5">
        {loading ? (
          <>
            <div className="w-14 h-14 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin mx-auto" />
            <h2 className="text-2xl font-bold text-white">Verifying Payment</h2>
            <p className="text-sm text-zinc-400">{message}</p>
          </>
        ) : (
          <>
            <div className="flex justify-center text-5xl">
              {statusState === "PAID" ? (
                <FaCheckCircle className="text-emerald-400" />
              ) : statusState === "PENDING" ? (
                <FaClock className="text-amber-400" />
              ) : (
                <FaTimesCircle className="text-rose-400" />
              )}
            </div>

            <h2 className="text-2xl font-bold text-white">
              {statusState === "PAID"
                ? "Payment Successful!"
                : statusState === "PENDING"
                ? "Payment Pending"
                : "Payment Failed"}
            </h2>
            <p className="text-sm text-zinc-300">{message}</p>
            {lastAttemptStatus && statusState === "PENDING" && (
              <p className="text-xs font-mono text-amber-300">
                Latest Cashfree attempt status: {lastAttemptStatus}
              </p>
            )}

            {paymentDetails && (
              <div className="bg-[#070c0a] border border-emerald-500/15 rounded-2xl p-4 text-left text-xs space-y-1.5 text-zinc-300">
                <p>
                  <span className="text-zinc-500">Transaction:</span>{" "}
                  <span className="font-mono">{paymentDetails.linkId}</span>
                </p>
                <p>
                  <span className="text-zinc-500">Amount:</span> ₹
                  {paymentDetails.amount}
                </p>
                <p>
                  <span className="text-zinc-500">Method:</span>{" "}
                  {paymentDetails.method}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              {statusState === "PENDING" && (
                <button
                  type="button"
                  onClick={handleManualRecheck}
                  className="btn-secondary flex-1"
                >
                  <FaRedo /> Check Again
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate("/mybookings")}
                className="btn-primary flex-1"
              >
                Go to My Tickets
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentStatus;
