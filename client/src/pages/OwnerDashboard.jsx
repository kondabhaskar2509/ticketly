import { useCallback, useEffect, useState } from "react";
import {
  FaBuilding,
  FaCalendarPlus,
  FaCheckCircle,
  FaFilm,
  FaHandshake,
  FaQrcode,
  FaRobot,
  FaRupeeSign,
  FaTicketAlt,
  FaTrash,
  FaUpload,
} from "react-icons/fa";
import { useAuth } from "../context/auth-context";
import { useToast } from "../context/toast-context";

const EVENT_TYPES = [
  "Festember Concerts",
  "Nittfest Concerts",
  "Pragyan Concerts",
  "Other College Concerts",
  "Chennai Events",
  "Madurai Events",
  "Tamilnadu Events",
  "Coimbatore Events",
];

const OwnerDashboard = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const token = localStorage.getItem("authToken");

  const [orgName, setOrgName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [requesting, setRequesting] = useState(false);

  const [tab, setTab] = useState("shows");
  const [myMovies, setMyMovies] = useState([]);
  const [myEvents, setMyEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create movie state
  const [movieForm, setMovieForm] = useState({
    title: "",
    poster: "",
    genres: "Drama, Action",
    releaseYear: String(new Date().getFullYear()),
    duration: "135",
    director: "",
    writer: "",
    actors: "",
    description: "",
  });
  const [uploadingMoviePoster, setUploadingMoviePoster] = useState(false);

  // Create show state
  const [showForm, setShowForm] = useState({
    title: "",
    poster: "",
    city: "",
    venue: "",
    timeframe: "",
    type: "",
    organizer: "",
    price: "0",
    description: "",
  });
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Create venue state
  const [venueForm, setVenueForm] = useState({
    name: "",
    city: "Vijayawada",
    location: "",
    slots: "10:00 AM, 1:30 PM, 5:00 PM, 8:30 PM",
  });

  // Check-in scanner state
  const [checkinId, setCheckinId] = useState("");
  const [checkinResult, setCheckinResult] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);

  const isPartner = user?.role === "owner" || user?.role === "admin";

  const loadPartnerData = useCallback(async () => {
    if (!isPartner || !token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [mvRes, evRes, vRes, bRes] = await Promise.all([
        fetch(`${process.env.BACKEND}/owner/movies`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${process.env.BACKEND}/owner/events`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${process.env.BACKEND}/venues`),
        fetch(`${process.env.BACKEND}/bookings/owner/all`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      setMyMovies(mvRes.ok ? await mvRes.json() : []);
      setMyEvents(evRes.ok ? await evRes.json() : []);
      setVenues(vRes.ok ? await vRes.json() : []);
      setBookings(bRes.ok ? await bRes.json() : []);
    } catch {
      toast.error("Failed to load partner dashboard data");
    } finally {
      setLoading(false);
    }
  }, [isPartner, token, toast]);

  useEffect(() => {
    loadPartnerData();
  }, [loadPartnerData]);

  const handleRequestAccess = async (e) => {
    e.preventDefault();
    setRequesting(true);
    try {
      const res = await fetch(`${process.env.BACKEND}/owner/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ organizationName: orgName, city, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      toast.success("Partner request submitted for admin approval!");
      await refreshUser();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRequesting(false);
    }
  };

  const uploadImageAsset = async (file, setBusy, onSuccess) => {
    if (!file) return;
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch(`${process.env.BACKEND}/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.imageUrl) throw new Error(data.error || "Upload failed");
      onSuccess(data.imageUrl);
      toast.success("Poster uploaded to Cloudinary!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePosterUpload = (e) =>
    uploadImageAsset(e.target.files?.[0], setUploadingPoster, (imageUrl) =>
      setShowForm((prev) => ({ ...prev, poster: imageUrl }))
    );

  const handleMoviePosterUpload = (e) =>
    uploadImageAsset(e.target.files?.[0], setUploadingMoviePoster, (imageUrl) =>
      setMovieForm((prev) => ({ ...prev, poster: imageUrl }))
    );

  const handleCreateMovie = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: movieForm.title,
        poster: movieForm.poster,
        genres: movieForm.genres
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean),
        releaseYear: Number(movieForm.releaseYear) || new Date().getFullYear(),
        duration: Number(movieForm.duration) || 120,
        director: movieForm.director,
        writer: movieForm.writer,
        actors: movieForm.actors
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        description: movieForm.description,
      };
      const res = await fetch(`${process.env.BACKEND}/movies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add movie");
      toast.success(`Published movie "${movieForm.title}"!`);
      setMovieForm({
        title: "",
        poster: "",
        genres: "Drama, Action",
        releaseYear: String(new Date().getFullYear()),
        duration: "135",
        director: "",
        writer: "",
        actors: "",
        description: "",
      });
      loadPartnerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteMovie = async (id) => {
    const ok = await toast.confirm({
      title: "Delete Movie",
      message: "Remove this movie listing from Ticketly?",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`${process.env.BACKEND}/movies/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete movie");
      toast.success("Movie removed");
      loadPartnerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteVenue = async (id) => {
    const ok = await toast.confirm({
      title: "Delete Theatre / Venue",
      message: "Remove this theatre from active showtimes?",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`${process.env.BACKEND}/venues/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete venue");
      toast.success("Theatre removed");
      loadPartnerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleGenerateCopy = async () => {
    if (!showForm.title.trim()) {
      toast.info("Enter a show title first so AI can write the copy.");
      return;
    }
    setAiGenerating(true);
    try {
      const res = await fetch(`${process.env.BACKEND}/ai/event-copy`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: showForm.title,
          type: showForm.type,
          city: showForm.city,
          venue: showForm.venue,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate copy");
      setShowForm((prev) => ({ ...prev, description: data.description }));
      toast.success("AI description drafted!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleCreateShow = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${process.env.BACKEND}/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...showForm,
          price: Number(showForm.price) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create show");
      toast.success(`Published "${showForm.title}"!`);
      setShowForm({
        title: "",
        poster: "",
        city: "",
        venue: "",
        timeframe: "",
        type: "",
        organizer: "",
        price: "0",
        description: "",
      });
      loadPartnerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteShow = async (id) => {
    const ok = await toast.confirm({
      title: "Delete Show",
      message: "Remove this show from public listings?",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`${process.env.BACKEND}/events/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete show");
      toast.success("Show removed");
      loadPartnerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateVenue = async (e) => {
    e.preventDefault();
    try {
      const slotsArray = venueForm.slots
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch(`${process.env.BACKEND}/venues`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: venueForm.name,
          city: venueForm.city,
          location: venueForm.location,
          slots: slotsArray,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add venue");
      toast.success(`Added venue "${venueForm.name}"`);
      setVenueForm({
        name: "",
        city: "Vijayawada",
        location: "",
        slots: "10:00 AM, 1:30 PM, 5:00 PM, 8:30 PM",
      });
      loadPartnerData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (!checkinId.trim()) return;
    setCheckingIn(true);
    setCheckinResult(null);
    try {
      const res = await fetch(
        `${process.env.BACKEND}/bookings/${checkinId.trim()}/checkin`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setCheckinResult({ ok: false, message: data.error, booking: data.booking });
      } else {
        setCheckinResult({
          ok: true,
          message: "Ticket Verified & Checked In!",
          booking: data.booking,
        });
        toast.success("Guest checked in!");
        loadPartnerData();
      }
    } catch {
      setCheckinResult({ ok: false, message: "Network error checking ticket." });
    } finally {
      setCheckingIn(false);
    }
  };

  if (!isPartner) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="glass-panel rounded-3xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FaHandshake className="text-xl" />
            </span>
            <div>
              <p className="text-xs font-mono uppercase text-emerald-400">
                Partner Onboarding
              </p>
              <h1 className="text-2xl font-bold text-white">
                Host Shows & Manage Venues
              </h1>
            </div>
          </div>

          {user?.ownerStatus === "pending" ? (
            <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm space-y-2">
              <p className="font-semibold">Application Pending Approval</p>
              <p className="text-zinc-300">
                Your partner request for{" "}
                <strong>{user.ownerProfile?.organizationName}</strong> is awaiting
                Admin review.
              </p>
            </div>
          ) : (
            <form onSubmit={handleRequestAccess} className="space-y-4">
              {user?.ownerStatus === "rejected" && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs">
                  Your previous application was declined. You may update your
                  details and reapply.
                </div>
              )}
              <div>
                <label className="field-label">Theatre / Organization Name</label>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g., Festember NIT Trichy / CineMax"
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Chennai / Vijayawada"
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Contact Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="field-input"
                />
              </div>
              <button
                type="submit"
                disabled={requesting}
                className="btn-primary w-full py-3"
              >
                {requesting ? "Submitting..." : "Apply for Partner Access"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const paidBookings = bookings.filter((b) => b.bookingStatus === "PAID");
  const totalRevenue = paidBookings.reduce(
    (sum, b) => sum + (Number(b.price) || 0),
    0
  );
  const checkedInCount = paidBookings.filter((b) => b.checkedInAt).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Owner & Organizer Console
          </p>
          <h1 className="text-3xl font-bold text-white mt-1">Partner Hub</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "movies", label: "Movies" },
            { id: "shows", label: "Shows & Events" },
            { id: "venues", label: "Theatres & Venues" },
            { id: "bookings", label: "Bookings" },
            { id: "checkin", label: "QR Check-In" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                tab === item.id
                  ? "bg-emerald-500 text-emerald-950"
                  : "bg-[#0b120f] border border-emerald-500/20 text-zinc-300 hover:border-emerald-400/50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: "Partner Movies", value: myMovies.length, icon: FaFilm },
          { label: "Active Shows", value: myEvents.length, icon: FaCalendarPlus },
          { label: "Confirmed Tickets", value: paidBookings.length, icon: FaTicketAlt },
          { label: "Gross Revenue", value: `₹${totalRevenue}`, icon: FaRupeeSign },
          { label: "Checked In", value: checkedInCount, icon: FaCheckCircle },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="emerald-card p-5 space-y-2">
              <div className="flex items-center justify-between text-emerald-400">
                <span className="text-xs font-mono uppercase text-zinc-400">
                  {kpi.label}
                </span>
                <Icon />
              </div>
              <p className="text-2xl font-bold text-white">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
        </div>
      ) : tab === "movies" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateMovie}
            className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FaFilm className="text-emerald-400" /> Add Movie Listing
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="field-label">Movie Title</label>
                <input
                  type="text"
                  required
                  value={movieForm.title}
                  onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Genres (comma-separated)</label>
                <input
                  type="text"
                  required
                  value={movieForm.genres}
                  onChange={(e) => setMovieForm({ ...movieForm, genres: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Release Year</label>
                <input
                  type="number"
                  required
                  value={movieForm.releaseYear}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, releaseYear: e.target.value })
                  }
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Duration (minutes)</label>
                <input
                  type="number"
                  required
                  min="30"
                  value={movieForm.duration}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, duration: e.target.value })
                  }
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Director</label>
                <input
                  type="text"
                  required
                  value={movieForm.director}
                  onChange={(e) =>
                    setMovieForm({ ...movieForm, director: e.target.value })
                  }
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Writer</label>
                <input
                  type="text"
                  value={movieForm.writer}
                  onChange={(e) => setMovieForm({ ...movieForm, writer: e.target.value })}
                  className="field-input"
                />
              </div>
            </div>

            <div>
              <label className="field-label">Cast (comma-separated)</label>
              <input
                type="text"
                placeholder="Actor 1, Actor 2, Actor 3"
                value={movieForm.actors}
                onChange={(e) => setMovieForm({ ...movieForm, actors: e.target.value })}
                className="field-input"
              />
            </div>

            <div>
              <label className="field-label">Poster URL or Upload</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  required
                  value={movieForm.poster}
                  onChange={(e) => setMovieForm({ ...movieForm, poster: e.target.value })}
                  placeholder="https://..."
                  className="field-input flex-1"
                />
                <label className="btn-secondary px-3 shrink-0 cursor-pointer">
                  <FaUpload />
                  {uploadingMoviePoster ? "..." : ""}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleMoviePosterUpload}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="field-label">Synopsis / Description</label>
              <textarea
                rows={3}
                required
                value={movieForm.description}
                onChange={(e) =>
                  setMovieForm({ ...movieForm, description: e.target.value })
                }
                className="field-input"
              />
            </div>

            <button type="submit" className="btn-primary w-full py-3">
              Publish Movie to Theatres
            </button>
          </form>

          <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white">
              Published Movies ({myMovies.length})
            </h2>
            {myMovies.length === 0 ? (
              <p className="text-sm text-zinc-400 py-8 text-center">
                No partner-published movies yet. Add one on the left to schedule it in your theatres!
              </p>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {myMovies.map((mv) => (
                  <div
                    key={mv.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#070c0a] border border-emerald-500/15"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={mv.poster}
                        alt={mv.title}
                        className="w-12 h-16 rounded-lg object-cover shrink-0 bg-zinc-900"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-white text-sm truncate">
                          {mv.title}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {mv.releaseYear} • {mv.duration}m • {(mv.genres || []).join(", ")}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMovie(mv.id)}
                      className="btn-danger px-3 py-2 text-xs shrink-0"
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === "shows" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateShow}
            className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-xl font-bold text-white">Publish New Show / Event</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="field-label">Title</label>
                <input
                  type="text"
                  required
                  value={showForm.title}
                  onChange={(e) => setShowForm({ ...showForm, title: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Category</label>
                <select
                  required
                  value={showForm.type}
                  onChange={(e) => setShowForm({ ...showForm, type: e.target.value })}
                  className="field-input"
                >
                  <option value="">Select type</option>
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">City</label>
                <input
                  type="text"
                  required
                  value={showForm.city}
                  onChange={(e) => setShowForm({ ...showForm, city: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Venue</label>
                <input
                  type="text"
                  required
                  value={showForm.venue}
                  onChange={(e) => setShowForm({ ...showForm, venue: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Date & Timeframe</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Dec 14, 7:00 PM"
                  value={showForm.timeframe}
                  onChange={(e) =>
                    setShowForm({ ...showForm, timeframe: e.target.value })
                  }
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Organizer</label>
                <input
                  type="text"
                  required
                  value={showForm.organizer}
                  onChange={(e) =>
                    setShowForm({ ...showForm, organizer: e.target.value })
                  }
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Ticket Price (₹, 0 = Free)</label>
                <input
                  type="number"
                  min="0"
                  value={showForm.price}
                  onChange={(e) => setShowForm({ ...showForm, price: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Poster URL or Upload</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    required
                    value={showForm.poster}
                    onChange={(e) =>
                      setShowForm({ ...showForm, poster: e.target.value })
                    }
                    placeholder="https://..."
                    className="field-input flex-1"
                  />
                  <label className="btn-secondary px-3 shrink-0">
                    <FaUpload />
                    {uploadingPoster ? "..." : ""}
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      className="hidden"
                      onChange={handlePosterUpload}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="field-label mb-0">Description</label>
                <button
                  type="button"
                  onClick={handleGenerateCopy}
                  disabled={aiGenerating}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  <FaRobot />
                  {aiGenerating ? "Drafting..." : "AI Draft Description"}
                </button>
              </div>
              <textarea
                rows={3}
                required
                value={showForm.description}
                onChange={(e) =>
                  setShowForm({ ...showForm, description: e.target.value })
                }
                className="field-input"
              />
            </div>

            <button type="submit" className="btn-primary w-full py-3">
              Publish Show
            </button>
          </form>

          <div className="lg:col-span-6 glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white">
              My Published Shows ({myEvents.length})
            </h2>
            {myEvents.length === 0 ? (
              <p className="text-sm text-zinc-400 py-8 text-center">
                You haven&apos;t published any shows yet.
              </p>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {myEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#070c0a] border border-emerald-500/15"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={ev.poster}
                        alt={ev.title}
                        className="w-12 h-14 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-white text-sm truncate">
                          {ev.title}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">
                          {ev.venue}, {ev.city} •{" "}
                          {Number(ev.price) > 0 ? `₹${ev.price}` : "Free"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteShow(ev.id)}
                      className="btn-danger px-3 py-2 text-xs shrink-0"
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === "venues" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateVenue}
            className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FaBuilding className="text-emerald-400" /> Add Theatre / Venue
            </h2>
            <div>
              <label className="field-label">Venue Name</label>
              <input
                type="text"
                required
                value={venueForm.name}
                onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">City</label>
              <input
                type="text"
                required
                value={venueForm.city}
                onChange={(e) => setVenueForm({ ...venueForm, city: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Full Address</label>
              <input
                type="text"
                required
                value={venueForm.location}
                onChange={(e) =>
                  setVenueForm({ ...venueForm, location: e.target.value })
                }
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Showtime Slots (comma-separated)</label>
              <input
                type="text"
                value={venueForm.slots}
                onChange={(e) => setVenueForm({ ...venueForm, slots: e.target.value })}
                className="field-input"
              />
            </div>
            <button type="submit" className="btn-primary w-full py-3">
              Add Venue
            </button>
          </form>

          <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white">Active Theatres & Venues</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {venues.map((v) => {
                const canDelete = user?.role === "admin" || (v.ownerId && v.ownerId === user?.id);
                return (
                  <div
                    key={v.id}
                    className="p-4 rounded-2xl bg-[#070c0a] border border-emerald-500/15 space-y-1.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-white truncate">{v.name}</p>
                        {v.city && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 shrink-0">
                            {v.city}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400">{v.location}</p>
                      <p className="text-[11px] font-mono text-emerald-400">
                        {(v.slots || []).join(" • ")}
                      </p>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteVenue(v.id)}
                        className="btn-danger px-2.5 py-2 text-xs shrink-0"
                        title="Delete Theatre"
                      >
                        <FaTrash />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : tab === "bookings" ? (
        <div className="glass-panel rounded-3xl overflow-hidden">
          {bookings.length === 0 ? (
            <div className="p-12 text-center text-zinc-400">
              No bookings recorded for your shows yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-[#070c0a] border-b border-emerald-500/20 text-xs font-mono uppercase text-emerald-400">
                  <tr>
                    <th className="py-3.5 px-5">Customer</th>
                    <th className="py-3.5 px-5">Show</th>
                    <th className="py-3.5 px-5">Amount</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5">Gate Check-In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-zinc-200">
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3.5 px-5">{b.email}</td>
                      <td className="py-3.5 px-5">{b.details?.title}</td>
                      <td className="py-3.5 px-5">₹{b.price}</td>
                      <td className="py-3.5 px-5">{b.bookingStatus}</td>
                      <td className="py-3.5 px-5 text-xs">
                        {b.checkedInAt
                          ? `Checked in ${new Date(b.checkedInAt).toLocaleTimeString()}`
                          : "Not scanned"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-lg mx-auto glass-panel rounded-3xl p-8 space-y-5">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FaQrcode className="text-xl" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-white">Gate Ticket Check-In</h2>
              <p className="text-xs text-zinc-400">
                Paste or scan a guest&apos;s Booking ID to validate entry
              </p>
            </div>
          </div>

          <form onSubmit={handleCheckIn} className="flex gap-2">
            <input
              type="text"
              value={checkinId}
              onChange={(e) => setCheckinId(e.target.value)}
              placeholder="Enter 24-char Booking ID..."
              className="field-input flex-1 font-mono text-xs"
            />
            <button type="submit" disabled={checkingIn} className="btn-primary">
              {checkingIn ? "Checking..." : "Verify"}
            </button>
          </form>

          {checkinResult && (
            <div
              className={`p-4 rounded-2xl border text-sm space-y-1 ${
                checkinResult.ok
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-100"
                  : "bg-rose-500/15 border-rose-500/40 text-rose-100"
              }`}
            >
              <p className="font-bold">{checkinResult.message}</p>
              {checkinResult.booking && (
                <p className="text-xs opacity-90">
                  {checkinResult.booking.details?.title} •{" "}
                  {checkinResult.booking.email}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;
