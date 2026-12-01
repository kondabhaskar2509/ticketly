import { useNavigate, useLocation } from "react-router-dom";
import {
  FaCalendarAlt,
  FaCompass,
  FaFilm,
  FaHandshake,
  FaHistory,
  FaShieldAlt,
  FaTicketAlt,
  FaTimes,
  FaUser,
} from "react-icons/fa";
import { useAuth } from "../context/auth-context";

const Sidebar = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { status, user } = useAuth();

  if (!open) return null;

  const handleNav = (path) => {
    navigate(path);
    onClose?.();
  };

  const links = [
    { label: "Discover", path: "/", icon: FaCompass },
    { label: "Movies", path: "/movies", icon: FaFilm },
    { label: "Shows & Events", path: "/events", icon: FaCalendarAlt },
  ];

  if (status === "success") {
    links.push(
      { label: "My Tickets", path: "/mybookings", icon: FaTicketAlt },
      { label: "Transactions", path: "/transaction-history", icon: FaHistory },
      { label: "Profile", path: "/profile", icon: FaUser },
      {
        label: user?.role === "owner" || user?.role === "admin" ? "Partner Hub" : "Become a Partner",
        path: "/owner",
        icon: FaHandshake,
      }
    );
    if (user?.role === "admin") {
      links.push({ label: "Admin Console", path: "/admin", icon: FaShieldAlt });
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[#070c0a] border-r border-emerald-500/20 p-5 flex flex-col justify-between shadow-2xl">
        <div>
          <div className="flex items-center justify-between pb-5 mb-5 border-b border-emerald-500/15">
            <span className="font-display text-lg font-bold text-white">
              Ticket<span className="text-emerald-400">ly</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
              aria-label="Close menu"
            >
              <FaTimes />
            </button>
          </div>

          <div className="space-y-1.5">
            {links.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    active
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "text-zinc-300 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className={active ? "text-emerald-400" : "text-zinc-500"} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-emerald-500/15 text-xs text-zinc-500">
          {status === "success" ? (
            <div className="flex items-center justify-between">
              <span className="truncate max-w-[160px] text-zinc-300">
                {user?.email}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 uppercase text-[10px] font-mono">
                {user?.role || "customer"}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav("/login")}
              className="btn-primary w-full"
            >
              Sign In to Book
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};

export default Sidebar;
