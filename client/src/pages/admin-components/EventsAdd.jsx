import { useState } from "react";
import { FaRobot, FaUpload } from "react-icons/fa";
import { useToast } from "../../context/toast-context";

const eventTypes = [
  "Festember Concerts",
  "Nittfest Concerts",
  "Pragyan Concerts",
  "Other College Concerts",
  "Chennai Events",
  "Madurai Events",
  "Tamilnadu Events",
  "Coimbatore Events",
];

const EventsAdd = ({ onEventAdded }) => {
  const toast = useToast();
  const [eventFormData, setEventFormData] = useState({
    title: "",
    poster: "",
    city: "",
    venue: "",
    timeframe: "",
    description: "",
    type: "",
    organizer: "",
    price: "0",
  });
  const [uploading, setUploading] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);

  const handleEventInputChange = (e) => {
    const { name, value } = e.target;
    setEventFormData({ ...eventFormData, [name]: value });
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch(`${process.env.BACKEND}/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.imageUrl) throw new Error(data.error || "Upload failed");
      setEventFormData((prev) => ({ ...prev, poster: data.imageUrl }));
      toast.success("Banner uploaded!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAiCopy = async () => {
    if (!eventFormData.title.trim()) {
      toast.info("Enter an event title first.");
      return;
    }
    setAiDrafting(true);
    try {
      const res = await fetch(`${process.env.BACKEND}/ai/event-copy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify(eventFormData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not draft description");
      setEventFormData((prev) => ({ ...prev, description: data.description }));
      toast.success("AI description drafted!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiDrafting(false);
    }
  };

  const handleEventSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${process.env.BACKEND}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({
          ...eventFormData,
          price: Number(eventFormData.price) || 0,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to add event");

      toast.success(`Show "${eventFormData.title}" added!`);
      setEventFormData({
        title: "",
        poster: "",
        city: "",
        venue: "",
        timeframe: "",
        description: "",
        type: "",
        organizer: "",
        price: "0",
      });
      onEventAdded?.();
    } catch (err) {
      toast.error(err.message || "Failed to add show");
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto space-y-5">
      <h2 className="text-2xl font-bold text-white">Add New Show / Event</h2>
      <form onSubmit={handleEventSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Title</label>
            <input
              type="text"
              name="title"
              value={eventFormData.title}
              onChange={handleEventInputChange}
              required
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Poster URL or Upload</label>
            <div className="flex gap-2">
              <input
                type="url"
                name="poster"
                value={eventFormData.poster}
                onChange={handleEventInputChange}
                required
                className="field-input flex-1"
              />
              <label className="btn-secondary px-3 shrink-0">
                <FaUpload /> {uploading ? "..." : ""}
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={handlePosterUpload}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="field-label">City</label>
            <input
              type="text"
              name="city"
              value={eventFormData.city}
              onChange={handleEventInputChange}
              required
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Venue</label>
            <input
              type="text"
              name="venue"
              value={eventFormData.venue}
              onChange={handleEventInputChange}
              required
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Timeframe</label>
            <input
              type="text"
              name="timeframe"
              value={eventFormData.timeframe}
              onChange={handleEventInputChange}
              required
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Category</label>
            <select
              name="type"
              value={eventFormData.type}
              onChange={handleEventInputChange}
              required
              className="field-input"
            >
              <option value="">Select type</option>
              {eventTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Organizer</label>
            <input
              type="text"
              name="organizer"
              value={eventFormData.organizer}
              onChange={handleEventInputChange}
              required
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Ticket Price (₹, 0 = Free)</label>
            <input
              type="number"
              min="0"
              name="price"
              value={eventFormData.price}
              onChange={handleEventInputChange}
              className="field-input"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="field-label mb-0">Description</label>
            <button
              type="button"
              onClick={handleAiCopy}
              disabled={aiDrafting}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              <FaRobot /> {aiDrafting ? "Drafting..." : "AI Draft Description"}
            </button>
          </div>
          <textarea
            name="description"
            value={eventFormData.description}
            onChange={handleEventInputChange}
            required
            rows={4}
            className="field-input"
          />
        </div>

        <button type="submit" className="btn-primary w-full py-3">
          Add Show
        </button>
      </form>
    </div>
  );
};

export default EventsAdd;
