import { useEffect, useState } from "react";
import { FaTrash } from "react-icons/fa";
import { useToast } from "../../context/toast-context";

const EventsDelete = () => {
  const toast = useToast();
  const [eventdata, setEventdata] = useState([]);

  useEffect(() => {
    fetch(`${process.env.BACKEND}/events`)
      .then((res) => res.json())
      .then((data) => setEventdata(Array.isArray(data) ? data : []))
      .catch(() => setEventdata([]));
  }, []);

  const handleDeleteEvent = async (ev) => {
    const ok = await toast.confirm({
      title: "Delete Show",
      message: `Remove "${ev.title}" from live listings?`,
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;

    try {
      const response = await fetch(`${process.env.BACKEND}/events/${ev.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });
      if (!response.ok) throw new Error();
      setEventdata((prev) => prev.filter((item) => item.id !== ev.id));
      toast.success("Show deleted");
    } catch {
      toast.error("Failed to delete show");
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 space-y-4">
      <h2 className="text-xl font-bold text-white">
        Manage Shows & Events ({eventdata.length})
      </h2>
      <div className="divide-y divide-white/10">
        {eventdata.map((event) => (
          <div
            key={event.id}
            className="flex items-center justify-between py-3 gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={event.poster}
                alt={event.title}
                className="w-12 h-12 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="font-semibold text-white truncate">{event.title}</p>
                <p className="text-xs text-zinc-400">
                  {event.city} • {event.venue} •{" "}
                  {Number(event.price) > 0 ? `₹${event.price}` : "Free"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDeleteEvent(event)}
              className="btn-danger px-3 py-2 text-xs shrink-0"
            >
              <FaTrash /> Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventsDelete;
