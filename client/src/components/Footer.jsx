import { Link } from "react-router-dom";
import { FaRobot, FaTicketAlt } from "react-icons/fa";

const Footer = ({ onOpenAi }) => {
  return (
    <footer className="border-t border-emerald-500/15 bg-[#050807] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-emerald-950">
              <FaTicketAlt />
            </span>
            <span className="font-display text-lg font-bold text-white">
              Ticket<span className="text-emerald-400">ly</span>
            </span>
          </div>
          <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
            Real-time cinema seating, live concerts, and campus festivals—with instant
            server-verified UPI checkout, live socket seat locks, and digital QR passes.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Explore
          </p>
          <div className="flex flex-col gap-2 text-zinc-400">
            <Link to="/movies" className="hover:text-emerald-300 transition">
              Movies
            </Link>
            <Link to="/events" className="hover:text-emerald-300 transition">
              Concerts & Shows
            </Link>
            <Link to="/mybookings" className="hover:text-emerald-300 transition">
              My Tickets
            </Link>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Partners & AI
          </p>
          <div className="flex flex-col gap-2 text-zinc-400">
            <Link to="/owner" className="hover:text-emerald-300 transition">
              Host Your Show / Venue
            </Link>
            <button
              type="button"
              onClick={onOpenAi}
              className="inline-flex items-center gap-2 text-left text-emerald-300 hover:text-emerald-200 transition cursor-pointer"
            >
              <FaRobot /> Chat with Poppy
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-4 text-center text-xs text-zinc-500">
        Ticketly © {new Date().getFullYear()} • Movies &amp; Live Experiences
      </div>
    </footer>
  );
};

export default Footer;

