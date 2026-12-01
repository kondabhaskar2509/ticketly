import { useEffect, useState } from "react";
import { FaHistory } from "react-icons/fa";
import { useAuth } from "../context/auth-context";

const TransactionHistory = () => {
  const { activeuser } = useAuth();
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPayments = async () => {
      const email = activeuser || localStorage.getItem("activeUser");
      const token = localStorage.getItem("authToken");
      if (!email || !token) {
        setPayments([]);
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `${process.env.BACKEND}/payments/user/${encodeURIComponent(email)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) throw new Error();
        const data = await res.json();
        setPayments(Array.isArray(data) ? data : []);
      } catch {
        setPayments([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPayments();
  }, [activeuser]);

  const totalPaid = payments
    .filter((p) => p.paymentStatus === "PAID")
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Billing Ledger
          </p>
          <h1 className="text-3xl font-bold text-white mt-1 flex items-center gap-3">
            <FaHistory className="text-emerald-400" /> Transaction History
          </h1>
        </div>
        <div className="emerald-card px-4 py-2.5 text-sm">
          <span className="text-zinc-400">Total Confirmed Spend: </span>
          <span className="font-bold text-emerald-400">₹{totalPaid}</span>
        </div>
      </div>

      <div className="glass-panel rounded-3xl overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex justify-center">
            <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
          </div>
        ) : payments.length === 0 ? (
          <div className="py-16 text-center text-zinc-400">
            No payment transactions found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-[#070c0a] border-b border-emerald-500/20 text-xs font-mono uppercase text-emerald-400">
                <tr>
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-5">Transaction ID</th>
                  <th className="py-3.5 px-5">Booking ID</th>
                  <th className="py-3.5 px-5">Method</th>
                  <th className="py-3.5 px-5">Amount</th>
                  <th className="py-3.5 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-200">
                {payments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-emerald-500/5 transition">
                    <td className="py-3.5 px-5 whitespace-nowrap text-zinc-400">
                      {new Date(payment.paymentDate || payment.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs">{payment.linkId}</td>
                    <td className="py-3.5 px-5 font-mono text-xs">{payment.bookingId}</td>
                    <td className="py-3.5 px-5">{payment.method || "UPI"}</td>
                    <td className="py-3.5 px-5 font-semibold text-white">
                      ₹{payment.amount}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          payment.paymentStatus === "PAID"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : payment.paymentStatus === "FAILED"
                            ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                            : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {payment.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default TransactionHistory;
