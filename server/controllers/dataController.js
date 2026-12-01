import { getSupabase } from "../db/supabase.js";
import { isAdminEmail } from "../middleware.js";
import { mapEventRow, mapMovieRow, mapVenueRow } from "../utils/mappers.js";
import { LANG_LABELS, mapTmdbCard, TMDB_GENRES, tmdbRequest } from "../utils/tmdb.js";

const isAdminUser = (user) =>
  user?.role === "admin" || isAdminEmail(user?.email);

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

export const getOwnerMoviesController = async (req, res) => {
  try {
    const supabase = getSupabase();
    let query = supabase
      .from("movies")
      .select("*")
      .order("id", { ascending: false });

    if (!isAdminUser(req.user)) {
      query = query.eq("created_by", req.user?.email?.toLowerCase());
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json((data || []).map(mapMovieRow));
  } catch (err) {
    console.error("Error fetching owner movies:", err);
    res.status(500).json({ error: "Failed to fetch partner movies" });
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
        created_by: req.user?.email?.toLowerCase() || null,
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
    const { data: existing, error: findErr } = await supabase
      .from("movies")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findErr || !existing) {
      return res.status(404).json({ error: "Movie not found" });
    }

    if (
      !isAdminUser(req.user) &&
      existing.created_by?.toLowerCase() !== req.user?.email?.toLowerCase()
    ) {
      return res.status(403).json({ error: "You can only delete your own movies" });
    }

    const { error: delErr } = await supabase.from("movies").delete().eq("id", id);
    if (delErr) throw delErr;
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

// Live TMDB Charts, Reviews & Booking Import
let chartsCache = { data: null, expiresAt: 0 };

const buildMovieRecordFromTmdb = async (tmdbId, createdBy) => {
  const d = await tmdbRequest(`/movie/${tmdbId}?append_to_response=credits`);
  const crew = d.credits?.crew || [];
  const dir = crew.find((c) => c.job === "Director");
  const wr = crew.find((c) => c.department === "Writing");
  const actors = (d.credits?.cast || []).slice(0, 4).map((a) => a.name);
  const mappedGenres = Array.from(
    new Set(
      (d.genres || [])
        .map((g) => TMDB_GENRES[g.id] || g.name)
        .filter(Boolean)
    )
  ).slice(0, 3);

  const supabase = getSupabase();
  const nextId = await getNextNumericId("movies");

  const { data: inserted, error } = await supabase
    .from("movies")
    .insert({
      id: nextId,
      title: d.title,
      poster: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : "",
      genres: mappedGenres.length > 0 ? mappedGenres : ["Drama"],
      actors,
      writer: wr?.name || "TMDB Featured",
      director: dir?.name || "TMDB Featured",
      duration: Number(d.runtime) || 135,
      release_year: d.release_date
        ? Number(d.release_date.slice(0, 4))
        : new Date().getFullYear(),
      description: d.overview || "",
      created_by: createdBy || "tmdb-sync",
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapMovieRow(inserted);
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

  const importedTitles = [];
  for (const m of (data.results || []).slice(0, limit)) {
    if (!m.poster_path || !m.title || !m.overview?.trim()) continue;
    if (existingTitles.has(m.title.toLowerCase())) continue;
    await buildMovieRecordFromTmdb(m.id, createdBy);
    existingTitles.add(m.title.toLowerCase());
    importedTitles.push(m.title);
  }

  return {
    importedCount: importedTitles.length,
    importedTitles,
  };
};

export const getTmdbChartsController = async (req, res) => {
  try {
    if (chartsCache.data && Date.now() < chartsCache.expiresAt) {
      return res.json(chartsCache.data);
    }

    const [southRes, hindiRes, englishRes, nowPlayingRes] = await Promise.all([
      tmdbRequest(
        "/discover/movie?with_original_language=ta|te|ml|kn&sort_by=popularity.desc&primary_release_date.gte=2023-01-01&vote_count.gte=5&page=1"
      ),
      tmdbRequest(
        "/discover/movie?with_original_language=hi&sort_by=popularity.desc&primary_release_date.gte=2023-01-01&vote_count.gte=5&page=1"
      ),
      tmdbRequest(
        "/discover/movie?with_original_language=en&sort_by=popularity.desc&primary_release_date.gte=2024-01-01&vote_count.gte=50&page=1"
      ),
      tmdbRequest("/movie/now_playing?region=IN&page=1"),
    ]);

    const formatList = (items = []) =>
      items
        .filter((m) => m.poster_path && m.title)
        .slice(0, 10)
        .map(mapTmdbCard);

    const payload = {
      southIndian: formatList(southRes.results),
      hindi: formatList(hindiRes.results),
      english: formatList(englishRes.results),
      nowPlaying: formatList(nowPlayingRes.results),
      updatedAt: new Date().toISOString(),
    };

    chartsCache = {
      data: payload,
      expiresAt: Date.now() + 15 * 60 * 1000,
    };

    res.json(payload);
  } catch (err) {
    console.error("TMDB charts error:", err);
    res.status(500).json({ error: err.message || "Failed to load TMDB charts" });
  }
};

export const getTmdbMovieDetailsController = async (req, res) => {
  try {
    const tmdbId = parseInt(req.params.tmdbId, 10);
    if (Number.isNaN(tmdbId)) {
      return res.status(400).json({ error: "Invalid TMDB ID" });
    }

    const d = await tmdbRequest(
      `/movie/${tmdbId}?append_to_response=credits,reviews,videos`
    );

    const crew = d.credits?.crew || [];
    const director = crew.find((c) => c.job === "Director")?.name || "";
    const writer = crew.find((c) => c.department === "Writing")?.name || "";
    const actors = (d.credits?.cast || []).slice(0, 8).map((a) => ({
      name: a.name,
      character: a.character || "",
      profile: a.profile_path
        ? `https://image.tmdb.org/t/p/w185${a.profile_path}`
        : null,
    }));

    const trailer = (d.videos?.results || []).find(
      (v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser")
    );

    const reviews = (d.reviews?.results || []).slice(0, 6).map((r) => ({
      id: r.id,
      author: r.author || r.author_details?.username || "Viewer",
      rating: r.author_details?.rating || null,
      content: r.content,
      createdAt: r.created_at,
    }));

    const supabase = getSupabase();
    const { data: localMovie } = await supabase
      .from("movies")
      .select("id")
      .ilike("title", d.title)
      .maybeSingle();

    res.json({
      tmdbId: d.id,
      localMovieId: localMovie?.id || null,
      title: d.title,
      tagline: d.tagline || "",
      poster: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : "",
      backdrop: d.backdrop_path
        ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}`
        : "",
      rating: d.vote_average ? Number(Number(d.vote_average).toFixed(1)) : 0,
      voteCount: d.vote_count || 0,
      language:
        LANG_LABELS[d.original_language] ||
        d.original_language?.toUpperCase() ||
        "Global",
      duration: Number(d.runtime) || 135,
      releaseDate: d.release_date || "",
      releaseYear: d.release_date
        ? Number(d.release_date.slice(0, 4))
        : new Date().getFullYear(),
      genres: (d.genres || []).map((g) => g.name).slice(0, 4),
      description: d.overview || "",
      director,
      writer,
      actors,
      trailerKey: trailer?.key || null,
      reviews,
    });
  } catch (err) {
    console.error("TMDB movie details error:", err);
    res.status(500).json({ error: err.message || "Failed to load TMDB movie details" });
  }
};

export const getTmdbReviewsByTitleController = async (req, res) => {
  try {
    const title = (req.query.title || "").trim();
    const year = req.query.year ? Number(req.query.year) : null;
    if (!title) {
      return res.status(400).json({ error: "title query parameter is required" });
    }

    const searchRes = await tmdbRequest(
      `/search/movie?query=${encodeURIComponent(title)}${
        year ? `&year=${year}` : ""
      }&page=1`
    );
    const match = (searchRes.results || [])[0];
    if (!match) {
      return res.json({ tmdbId: null, rating: 0, voteCount: 0, reviews: [], trailerKey: null });
    }

    const d = await tmdbRequest(
      `/movie/${match.id}?append_to_response=reviews,videos`
    );
    const trailer = (d.videos?.results || []).find(
      (v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser")
    );

    res.json({
      tmdbId: d.id,
      rating: d.vote_average ? Number(Number(d.vote_average).toFixed(1)) : 0,
      voteCount: d.vote_count || 0,
      trailerKey: trailer?.key || null,
      reviews: (d.reviews?.results || []).slice(0, 5).map((r) => ({
        id: r.id,
        author: r.author || r.author_details?.username || "Viewer",
        rating: r.author_details?.rating || null,
        content: r.content,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    console.error("TMDB reviews lookup error:", err);
    res.json({ tmdbId: null, rating: 0, voteCount: 0, reviews: [], trailerKey: null });
  }
};

export const bookTmdbMovieController = async (req, res) => {
  try {
    const tmdbId = parseInt(req.body?.tmdbId, 10);
    if (Number.isNaN(tmdbId)) {
      return res.status(400).json({ error: "Valid tmdbId is required" });
    }

    const detail = await tmdbRequest(`/movie/${tmdbId}`);
    const supabase = getSupabase();
    const { data: existing } = await supabase
      .from("movies")
      .select("*")
      .ilike("title", detail.title)
      .maybeSingle();

    if (existing) {
      return res.json({ status: "success", movie: mapMovieRow(existing) });
    }

    const created = await buildMovieRecordFromTmdb(
      tmdbId,
      req.user?.email?.toLowerCase() || "tmdb-book"
    );
    res.status(201).json({ status: "success", movie: created });
  } catch (err) {
    console.error("TMDB book-movie error:", err);
    res.status(500).json({ error: err.message || "Failed to prepare movie for booking" });
  }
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
      .map(mapTmdbCard);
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
