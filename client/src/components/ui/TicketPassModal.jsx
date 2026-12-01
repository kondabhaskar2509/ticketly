import { useMemo } from "react";
import { FaCheckCircle, FaCopy, FaPrint, FaTimes, FaTicketAlt } from "react-icons/fa";
import { useToast } from "../../context/toast-context";

const generateMatrix = (seedStr) => {
  const size = 21;
  const cells = [];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let filled = false;
      if (isFinder(r, c)) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        filled =
          lr === 0 ||
          lr === 6 ||
          lc === 0 ||
          lc === 6 ||
          (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else {
        const bit = ((hash >>> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        filled = bit === 1;
      }
      if (filled) cells.push({ r, c });
    }
  }
  return { size, cells };
};

const TicketPassModal = ({ booking, onClose }) => {
  const toast = useToast();
  const matrix = useMemo(
    () => generateMatrix(String(booking?._id || "ticketly")),
    [booking?._id]
  );

  if (!booking) return null;

  const details = booking.details || {};
  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(booking._id);
      toast.success("Booking ID copied for gate check-in!");
    } catch {
      toast.info(`Booking ID: ${booking._id}`);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-[#0b120f] border border-emerald-500/30 shadow-[0_25px_70px_rgba(16,185,129,0.25)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-emerald-600/20 via-emerald-500/10 to-transparent border-b border-emerald-500/20">
          <div className="flex items-center gap-2.5 text-emerald-300 font-display font-bold">
            <FaTicketAlt />
            <span>DIGITAL E-TICKET</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            <FaTimes />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 mb-2 uppercase">
              <FaCheckCircle /> {booking.bookingStatus}
            </span>
            <h3 className="text-2xl font-bold text-white leading-tight">
              {details.title}
            </h3>
            <p className="text-sm text-zinc-400 mt-1">
              {booking.type === "movie"
                ? `${details.theatre} • ${details.selectedDate} • ${details.slot}`
                : `${details.venue}, ${details.city} • ${details.timeframe}`}
            </p>
          </div>

          {/* Perforated divider */}
          <div className="relative border-t border-dashed border-emerald-500/30 my-2">
            <div className="absolute -left-9 -top-3 w-6 h-6 rounded-full bg-[#050807] border-r border-emerald-500/30" />
            <div className="absolute -right-9 -top-3 w-6 h-6 rounded-full bg-[#050807] border-l border-emerald-500/30" />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5 bg-[#070b09] border border-emerald-500/15 rounded-2xl p-4">
            <div className="bg-white p-2.5 rounded-xl shrink-0">
              <svg
                width="108"
                height="108"
                viewBox={`0 0 ${matrix.size} ${matrix.size}`}
                aria-label="Ticket verification matrix"
              >
                <rect width={matrix.size} height={matrix.size} fill="#ffffff" />
                {matrix.cells.map((cell, i) => (
                  <rect
                    key={i}
                    x={cell.c}
                    y={cell.r}
                    width="1"
                    height="1"
                    fill="#052e16"
                  />
                ))}
              </svg>
            </div>
            <div className="space-y-2 text-xs w-full">
              <div>
                <p className="text-zinc-500 uppercase tracking-wider">Booking Pass ID</p>
                <p className="font-mono text-emerald-300 break-all font-semibold">
                  {booking._id}
                </p>
              </div>
              {booking.type === "movie" && details.selectedSeats && (
                <div>
                  <p className="text-zinc-500 uppercase tracking-wider">Seats</p>
                  <p className="text-zinc-100 font-semibold">
                    {details.selectedSeats.join(", ")}
                  </p>
                </div>
              )}
              {booking.type === "event" && (
                <div>
                  <p className="text-zinc-500 uppercase tracking-wider">Passes</p>
                  <p className="text-zinc-100 font-semibold">
                    {details.quantity || 1} Guest Pass{(details.quantity || 1) > 1 ? "es" : ""}
                  </p>
                </div>
              )}
              <div>
                <p className="text-zinc-500 uppercase tracking-wider">Amount Paid</p>
                <p className="text-emerald-400 font-bold text-sm">
                  {Number(booking.price) > 0 ? `₹${booking.price}` : "Free Pass"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={copyId} className="btn-secondary flex-1">
              <FaCopy /> Copy ID
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary flex-1"
            >
              <FaPrint /> Print Pass
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketPassModal;

