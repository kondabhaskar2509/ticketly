import { useEffect, useState } from "react";

const AllPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${process.env.BACKEND}/payments/admin/all`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("authToken")}`,
      },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setPayments(Array.isArray(data) ? data : []))
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  }, []);

  const totalPaid = payments
    .filter((p) => p.paymentStatus === "PAID")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  return (
    <div className="glass-panel rounded-3xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-white">
          All Transactions ({payments.length})
        </h2>
        <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm">
          <span className="text-zinc-400">Confirmed Volume: </span>
          <span className="font-bold text-emerald-400">₹{totalPaid}</span>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
        </div>
      ) : payments.length === 0 ? (
        <p className="text-center text-zinc-400 py-8">No payment records found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-[#070c0a] border-b border-emerald-500/20 text-xs font-mono uppercase text-emerald-400">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Link ID</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-200">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-emerald-500/5">
                  <td className="py-3 px-4 text-xs text-zinc-400 whitespace-nowrap">
                    {new Date(p.paymentDate || p.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono">{p.email}</td>
                  <td className="py-3 px-4 text-xs font-mono">{p.linkId}</td>
                  <td className="py-3 px-4">{p.method}</td>
                  <td className="py-3 px-4 font-semibold text-white">
                    ₹{p.amount}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        p.paymentStatus === "PAID"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : p.paymentStatus === "FAILED"
                          ? "bg-rose-500/15 text-rose-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {p.paymentStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AllPayments;
