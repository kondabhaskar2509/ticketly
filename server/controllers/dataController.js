import { getSupabase } from "../db/supabase.js";
import { getAdminEmail } from "../middleware.js";
import { mapEventRow, mapMovieRow, mapVenueRow } from "../utils/mappers.js";

const isAdminUser = (user) =>
  user?.role === "admin" || user?.email?.toLowerCase() === getAdminEmail();

const getNextNumericId = async (table) => {
  const supabase = getSupabase();
  const { data } = await supabase
    .from(table)
    .select("id")
    .order("id", { ascending: false })
    .limit(1);
  return data && data.length > 0 ? Number(data[0].id) + 1 : 1;
};

// Movie Controllers
export const getMoviesController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("movies")
      .select("*")
      .order("id", { ascending: false });
    if (error) throw error;
    res.json((data || []).map(mapMovieRow));
  } catch (err) {
    console.error("Error fetching movies:", err);
    res.status(500).json({ error: "Failed to fetch movies" });
  }
};

export const getMovieByIdController = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid movie ID" });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("movies")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) {
      return res.status(404).json({ error: "Movie not found" });
    }
    res.json(mapMovieRow(data));
  } catch (err) {
    console.error("Error fetching movie:", err);
    res.status(500).json({ error: "Failed to fetch movie" });
  }
};

export const createMovieController = async (req, res) => {
  try {
    const movie = req.body || {};
    if (!movie.title?.trim()) {
      return res.status(400).json({ error: "Title is required" });
    }

    const supabase = getSupabase();
    const nextId = movie.id ? Number(movie.id) : await getNextNumericId("movies");

    const { data, error } = await supabase
      .from("movies")
      .insert({
        id: nextId,
        title: movie.title.trim(),
        poster: movie.poster || "",
        genres: Array.isArray(movie.genres) ? movie.genres : [],
        actors: Array.isArray(movie.actors) ? movie.actors : [],
        writer: movie.writer || "",
        director: movie.director || "",
        duration: Number(movie.duration) || 120,
        release_year: Number(movie.releaseYear) || new Date().getFullYear(),
        description: movie.description || "",
        created_by: req.user?.email || null,
      })
      .select("*")
      .single();

    if (error) throw error;
    const mapped = mapMovieRow(data);
    res.status(201).json({ status: "success", id: mapped.id, movie: mapped });
  } catch (err) {
    console.error("Error creating movie:", err);
    res.status(500).json({ error: "Failed to create movie" });
  }
};

export const deleteMovieController = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("movies")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) throw error;
    if (!data || data.length === 0) {
      return res.status(404).json({ error: "Movie not found" });
    }
    res.json({ status: "success" });
  } catch (err) {
    console.error("Error deleting movie:", err);
    res.status(500).json({ error: "Failed to delete movie" });
  }
};

// Event / Show Controllers
export const getEventsController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("id", { ascending: false });
    if (error) throw error;
    res.json((data || []).map(mapEventRow));
  } catch (err) {
    console.error("Error fetching events:", err);
    res.status(500).json({ error: "Failed to fetch events" });
  }
};

export const getOwnerEventsController = async (req, res) => {
  try {
    const supabase = getSupabase();
    let query = supabase
      .from("events")
      .select("*")
      .order("id", { ascending: false });

    if (!isAdminUser(req.user)) {
      query = query.eq("owner_email", req.user?.email?.toLowerCase());
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json((data || []).map(mapEventRow));
  } catch (err) {
    console.error("Error fetching owner events:", err);
    res.status(500).json({ error: "Failed to fetch partner shows" });
  }
};

export const getEventByIdController = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid event ID" });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return res.status(404).json({ error: "Event not found" });
    }
    res.json(mapEventRow(data));
  } catch (err) {
    console.error("Error fetching event:", err);
    res.status(500).json({ error: "Failed to fetch event" });
  }
};

export const createEventController = async (req, res) => {
  try {
    const event = req.body || {};
    if (!event.title?.trim()) {
      return res.status(400).json({ error: "Title is required" });
    }

    const supabase = getSupabase();
    const nextId = event.id ? Number(event.id) : await getNextNumericId("events");

    const { data, error } = await supabase
      .from("events")
      .insert({
        id: nextId,
        title: event.title.trim(),
        poster: event.poster || "",
        city: event.city || "",
        venue: event.venue || "",
        timeframe: event.timeframe || "",
        description: event.description || "",
        type: event.type || "",
        organizer: event.organizer || "",
        price: Math.max(0, Number(event.price) || 0),
        owner_email: req.user?.email?.toLowerCase() || null,
      })
      .select("*")
      .single();

    if (error) throw error;
    const mapped = mapEventRow(data);
    res.status(201).json({ status: "success", id: mapped.id, event: mapped });
  } catch (err) {
    console.error("Error creating event:", err);
    res.status(500).json({ error: "Failed to create event" });
  }
};

export const deleteEventController = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const supabase = getSupabase();
    const { data: existing, error: findErr } = await supabase
      .from("events")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findErr || !existing) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (
      !isAdminUser(req.user) &&
      existing.owner_email?.toLowerCase() !== req.user?.email?.toLowerCase()
    ) {
      return res.status(403).json({ error: "You can only delete your own shows" });
    }

    const { error: delErr } = await supabase.from("events").delete().eq("id", id);
    if (delErr) throw delErr;
    res.json({ status: "success" });
  } catch (err) {
    console.error("Error deleting event:", err);
    res.status(500).json({ error: "Failed to delete event" });
  }
};

// Venue / Theatre Controllers
export const getVenuesController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("venues")
      .select("*")
      .order("id", { ascending: true });
    if (error) throw error;
    res.json((data || []).map(mapVenueRow));
  } catch (err) {
    console.error("Error fetching venues:", err);
    res.status(500).json({ error: "Failed to fetch venues" });
  }
};

export const createVenueController = async (req, res) => {
  try {
    const { name, city, location, slots } = req.body || {};
    if (!name?.trim() || !location?.trim()) {
      return res
        .status(400)
        .json({ error: "Venue name and location are required" });
    }

    const supabase = getSupabase();
    const id = await getNextNumericId("venues");
    const parsedSlots =
      Array.isArray(slots) && slots.length > 0
        ? slots
        : ["10:00 AM", "1:30 PM", "5:00 PM", "8:30 PM"];

    const { data, error } = await supabase
      .from("venues")
      .insert({
        id,
        name: name.trim(),
        city: (city || "Vijayawada").trim(),
        location: location.trim(),
        slots: parsedSlots,
        owner_email: req.user?.email?.toLowerCase() || null,
      })
      .select("*")
      .single();

    if (error) throw error;
    res.status(201).json({ status: "success", venue: mapVenueRow(data) });
  } catch (err) {
    console.error("Error creating venue:", err);
    res.status(500).json({ error: "Failed to create venue" });
  }
};

export const deleteVenueController = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const supabase = getSupabase();
    const { data: existing, error: findErr } = await supabase
      .from("venues")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findErr || !existing) {
      return res.status(404).json({ error: "Venue not found" });
    }

    if (
      !isAdminUser(req.user) &&
      existing.owner_email?.toLowerCase() !== req.user?.email?.toLowerCase()
    ) {
      return res.status(403).json({ error: "You can only delete your own venues" });
    }

    const { error: delErr } = await supabase.from("venues").delete().eq("id", id);
    if (delErr) throw delErr;
    res.json({ status: "success" });
  } catch (err) {
    console.error("Error deleting venue:", err);
    res.status(500).json({ error: "Failed to delete venue" });
  }
};

// Live TMDB Now Playing Sync (uses TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY)
const TMDB_GENRES = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  18: "Drama",
  27: "Horror",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
  36: "Historical",
  14: "Adventure",
  9648: "Thriller",
};

const tmdbRequest = async (pathAndQuery) => {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (!token && !apiKey) {
    throw new Error("TMDB credentials are not configured in server/.env");
  }

  const sep = pathAndQuery.includes("?") ? "&" : "?";
  const url = token
    ? `https://api.themoviedb.org/3${pathAndQuery}`
    : `https://api.themoviedb.org/3${pathAndQuery}${sep}api_key=${encodeURIComponent(
        apiKey
      )}`;

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.status_message || `TMDB API error (${res.status})`);
  }
  return data;
};

export const syncTmdbNowPlaying = async ({
  region = "IN",
  limit = 10,
  createdBy = "tmdb-sync",
} = {}) => {
  if (!process.env.TMDB_READ_ACCESS_TOKEN && !process.env.TMDB_API_KEY) {
    return { importedCount: 0, importedTitles: [] };
  }

  const data = await tmdbRequest(
    `/movie/now_playing?region=${encodeURIComponent(region)}&page=1`
  );

  const supabase = getSupabase();
  const { data: existingMovies } = await supabase.from("movies").select("title");
  const existingTitles = new Set(
    (existingMovies || []).map((m) => m.title.toLowerCase())
  );

  let nextId = await getNextNumericId("movies");
  const toInsert = [];

  for (const m of (data.results || []).slice(0, limit)) {
    if (!m.poster_path || !m.title || !m.overview?.trim()) continue;
    if (existingTitles.has(m.title.toLowerCase())) continue;

    let director = "TMDB Featured";
    let writer = "TMDB Featured";
    let actors = [];
    let duration = 135;

    try {
      const d = await tmdbRequest(
        `/movie/${m.id}?append_to_response=credits`
      );
      if (d.runtime) duration = Number(d.runtime);
      const crew = d.credits?.crew || [];
      const dir = crew.find((c) => c.job === "Director");
      const wr = crew.find((c) => c.department === "Writing");
      if (dir?.name) director = dir.name;
      if (wr?.name) writer = wr.name;
      actors = (d.credits?.cast || []).slice(0, 4).map((a) => a.name);
    } catch {
      // Keep base metadata if detail call fails
    }

    const mappedGenres = Array.from(
      new Set(
        (m.genre_ids || [])
          .map((gid) => TMDB_GENRES[gid])
          .filter(Boolean)
      )
    ).slice(0, 3);

    toInsert.push({
      id: nextId++,
      title: m.title,
      poster: `https://image.tmdb.org/t/p/w500${m.poster_path}`,
      genres: mappedGenres.length > 0 ? mappedGenres : ["Drama"],
      actors,
      writer,
      director,
      duration,
      release_year: m.release_date
        ? Number(m.release_date.slice(0, 4))
        : new Date().getFullYear(),
      description: m.overview || "",
      created_by: createdBy,
    });
    existingTitles.add(m.title.toLowerCase());
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from("movies").insert(toInsert);
    if (error) throw error;
  }

  return {
    importedCount: toInsert.length,
    importedTitles: toInsert.map((m) => m.title),
  };
};

export const getTmdbNowPlayingController = async (req, res) => {
  try {
    const region = (req.query.region || "IN").toUpperCase();
    const data = await tmdbRequest(
      `/movie/now_playing?region=${encodeURIComponent(region)}&page=1`
    );
    const list = (data.results || [])
      .filter((m) => m.poster_path && m.title)
      .slice(0, 12)
      .map((m) => ({
        tmdbId: m.id,
        title: m.title,
        poster: `https://image.tmdb.org/t/p/w500${m.poster_path}`,
        genres: (m.genre_ids || [])
          .map((gid) => TMDB_GENRES[gid])
          .filter(Boolean)
          .slice(0, 3),
        releaseYear: m.release_date
          ? Number(m.release_date.slice(0, 4))
          : new Date().getFullYear(),
        description: m.overview || "",
      }));
    res.json(list);
  } catch (err) {
    console.error("TMDB fetch error:", err);
    res.status(500).json({ error: err.message || "Failed to fetch TMDB now playing" });
  }
};

export const importTmdbNowPlayingController = async (req, res) => {
  try {
    const region = (req.body?.region || "IN").toUpperCase();
    const result = await syncTmdbNowPlaying({
      region,
      limit: 10,
      createdBy: req.user?.email || "tmdb-sync",
    });
    res.json({ status: "success", ...result });
  } catch (err) {
    console.error("TMDB import error:", err);
    res.status(500).json({ error: err.message || "Failed to import live movies from TMDB" });
  }
};
