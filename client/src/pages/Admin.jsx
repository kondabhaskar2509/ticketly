import { useEffect, useState } from "react";
import { FaCheck, FaShieldAlt, FaTimes } from "react-icons/fa";
import { useToast } from "../context/toast-context";
import MoviesAdd from "./admin-components/MoviesAdd";
import MoviesDelete from "./admin-components/MoviesDelete";
import EventsAdd from "./admin-components/EventsAdd";
import EventsDelete from "./admin-components/EventsDelete";
import AllBookings from "./admin-components/AllBookings";
import AllPayments from "./admin-components/AllPayments";

const Admin = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState("partners");
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch(`${process.env.BACKEND}/admin/users`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setUsers([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handlePartnerDecision = async (email, action) => {
    try {
      const res = await fetch(`${process.env.BACKEND}/admin/owner-status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({ email, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      toast.success(
        action === "approve"
          ? `Approved ${email} as Partner!`
          : `Declined partner request for ${email}`
      );
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pendingOwners = users.filter((u) => u.ownerStatus === "pending");

  const tabs = [
    { id: "partners", label: `Partners (${pendingOwners.length})` },
    { id: "addMovie", label: "Add Movie" },
    { id: "deleteMovie", label: "Manage Movies" },
    { id: "addEvent", label: "Add Show" },
    { id: "deleteEvent", label: "Manage Shows" },
    { id: "allBookings", label: "All Bookings" },
    { id: "allPayments", label: "All Payments" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Super Admin Console
          </p>
          <h1 className="text-3xl font-bold text-white mt-1 flex items-center gap-3">
            <FaShieldAlt className="text-emerald-400" /> Platform Administration
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === t.id
                  ? "bg-emerald-500 text-emerald-950"
                  : "bg-[#0b120f] border border-emerald-500/20 text-zinc-300 hover:border-emerald-400/50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "partners" && (
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white">
              Pending Partner Applications ({pendingOwners.length})
            </h2>
            {loadingUsers ? (
              <div className="py-8 flex justify-center">
                <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
              </div>
            ) : pendingOwners.length === 0 ? (
              <p className="text-sm text-zinc-400">
                No pending partner applications right now.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingOwners.map((u) => (
                  <div
                    key={u.email}
                    className="p-4 rounded-2xl bg-[#070c0a] border border-emerald-500/20 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-sm">
                      <p className="font-bold text-white">
                        {u.ownerProfile?.organizationName || u.name}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {u.email} • {u.ownerProfile?.city}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handlePartnerDecision(u.email, "approve")}
                        className="btn-primary py-2 px-3 text-xs"
                      >
                        <FaCheck /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePartnerDecision(u.email, "reject")}
                        className="btn-danger py-2 px-3 text-xs"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="px-6 py-4 border-b border-emerald-500/15">
              <h2 className="text-lg font-bold text-white">
                All Users ({users.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-[#070c0a] text-xs font-mono uppercase text-emerald-400 border-b border-emerald-500/15">
                  <tr>
                    <th className="py-3 px-5">Name</th>
                    <th className="py-3 px-5">Email</th>
                    <th className="py-3 px-5">Role</th>
                    <th className="py-3 px-5">Partner Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-zinc-200">
                  {users.map((u) => (
                    <tr key={u.email}>
                      <td className="py-3 px-5">{u.name}</td>
                      <td className="py-3 px-5 font-mono text-xs">{u.email}</td>
                      <td className="py-3 px-5 uppercase text-xs font-mono text-emerald-300">
                        {u.role}
                      </td>
                      <td className="py-3 px-5 text-xs text-zinc-400">
                        {u.ownerStatus}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "addMovie" && (
        <MoviesAdd onMovieAdded={() => setActiveTab("deleteMovie")} />
      )}
      {activeTab === "deleteMovie" && <MoviesDelete />}
      {activeTab === "addEvent" && (
        <EventsAdd onEventAdded={() => setActiveTab("deleteEvent")} />
      )}
      {activeTab === "deleteEvent" && <EventsDelete />}
      {activeTab === "allBookings" && <AllBookings />}
      {activeTab === "allPayments" && <AllPayments />}
    </div>
  );
};

export default Admin;
