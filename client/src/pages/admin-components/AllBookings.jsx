import { useEffect, useState } from "react";

const AllBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${process.env.BACKEND}/bookings/admin/all`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("authToken")}`,
      },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setBookings(Array.isArray(data) ? data : []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = bookings.filter((b) =>
    !search.trim()
      ? true
      : `${b.email} ${b.details?.title} ${b._id} ${b.bookingStatus}`
          .toLowerCase()
          .includes(search.toLowerCase())
  );

  return (
    <div className="glass-panel rounded-3xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-white">
          All Platform Bookings ({filtered.length})
        </h2>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by email, title, ID..."
          className="field-input sm:w-72"
        />
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-zinc-400 py-8">No bookings found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-[#070c0a] border-b border-emerald-500/20 text-xs font-mono uppercase text-emerald-400">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-zinc-200">
              {filtered.map((b) => (
                <tr key={b._id} className="hover:bg-emerald-500/5">
                  <td className="py-3 px-4 text-xs text-zinc-400 whitespace-nowrap">
                    {new Date(b.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono">{b.email}</td>
                  <td className="py-3 px-4 uppercase text-xs font-mono">
                    {b.type}
                  </td>
                  <td className="py-3 px-4">{b.details?.title || "—"}</td>
                  <td className="py-3 px-4 font-semibold text-emerald-400">
                    ₹{b.price}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        b.bookingStatus === "PAID"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : b.bookingStatus === "FAILED"
                          ? "bg-rose-500/15 text-rose-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {b.bookingStatus}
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

export default AllBookings;
