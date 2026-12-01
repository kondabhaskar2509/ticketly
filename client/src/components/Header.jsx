import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FaBars, FaRobot, FaSignOutAlt, FaTicketAlt, FaUserCircle } from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";

const Header = ({ onOpenSidebar, onOpenAi }) => {
  const navigate = useNavigate();
  const { status, user, logout } = useAuth();
  const toast = useToast();
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const total =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
      isActive
        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
        : "text-zinc-300 hover:text-emerald-200 hover:bg-white/5"
    }`;

  const handleLogout = () => {
    logout();
    toast.success("Signed out safely");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-xl bg-[#050807]/85 border-b border-emerald-500/15">
      {/* Top Scroll Progress Bar */}
      <div
        className="h-[2px] bg-gradient-to-r from-emerald-500 via-teal-400 to-lime-300 transition-[width] duration-75"
        style={{ width: `${scrollProgress}%` }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="p-2 rounded-xl text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 transition cursor-pointer"
            aria-label="Open menu"
          >
            <FaBars className="text-lg" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex items-center gap-2.5 group cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.45)] group-hover:scale-105 transition">
              <FaTicketAlt />
            </span>
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
              Ticket<span className="text-emerald-400">ly</span>
            </span>
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-1.5">
          <NavLink to="/" className={navLinkClass}>
            Discover
          </NavLink>
          <NavLink to="/movies" className={navLinkClass}>
            Movies
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Shows & Events
          </NavLink>
          {status === "success" && (
            <NavLink to="/mybookings" className={navLinkClass}>
              My Tickets
            </NavLink>
          )}
          {status === "success" && (user?.role === "owner" || user?.role === "admin") && (
            <NavLink to="/owner" className={navLinkClass}>
              Partner Hub
            </NavLink>
          )}
          {status === "success" && user?.role === "admin" && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAi}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-semibold hover:bg-emerald-500/20 transition cursor-pointer"
          >
            <FaRobot className="text-emerald-400" />
            <span className="hidden sm:inline">Ask Poppy</span>
          </button>

          {status !== "success" ? (
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="btn-primary py-2 px-4 text-xs sm:text-sm"
            >
              Sign In
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/5 border border-emerald-500/20 hover:border-emerald-400/50 transition cursor-pointer"
                title={user?.email}
              >
                {user?.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="w-6 h-6 rounded-full object-cover border border-emerald-400/50"
                  />
                ) : (
                  <FaUserCircle className="text-emerald-400 text-lg" />
                )}
                <span className="hidden sm:inline text-xs font-semibold text-zinc-200 max-w-[110px] truncate">
                  {user?.name || "Account"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/25 transition cursor-pointer"
                aria-label="Sign out"
                title="Sign out"
              >
                <FaSignOutAlt />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
