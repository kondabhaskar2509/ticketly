export const TMDB_GENRES = {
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

export const LANG_LABELS = {
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  kn: "Kannada",
  hi: "Hindi",
  en: "English",
};

export const tmdbRequest = async (pathAndQuery) => {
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

export const mapTmdbCard = (m) => ({
  tmdbId: m.id,
  title: m.title,
  poster: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : "",
  backdrop: m.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}`
    : "",
  rating: m.vote_average ? Number(Number(m.vote_average).toFixed(1)) : 0,
  voteCount: m.vote_count || 0,
  language: LANG_LABELS[m.original_language] || m.original_language?.toUpperCase() || "Global",
  languageCode: m.original_language || "en",
  releaseDate: m.release_date || "",
  releaseYear: m.release_date
    ? Number(m.release_date.slice(0, 4))
    : new Date().getFullYear(),
  genres: Array.from(
    new Set((m.genre_ids || []).map((gid) => TMDB_GENRES[gid]).filter(Boolean))
  ).slice(0, 3),
  overview: m.overview || "",
});

