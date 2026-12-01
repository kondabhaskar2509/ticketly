import { useState } from "react";
import { FaFilm, FaTimes, FaUpload } from "react-icons/fa";
import { useToast } from "../../context/toast-context";

const movieGenres = [
  "Action",
  "Comedy",
  "Drama",
  "Horror",
  "Thriller",
  "Sci-Fi",
  "Romance",
  "Historical",
  "Crime",
  "Adventure",
  "Animation",
];

const MoviesAdd = ({ onMovieAdded }) => {
  const toast = useToast();
  const [movieFormData, setMovieFormData] = useState({
    title: "",
    poster: "",
    genres: [],
    actors: [],
    writer: "",
    director: "",
    duration: 120,
    releaseYear: new Date().getFullYear(),
    description: "",
  });
  const [genreInput, setGenreInput] = useState("");
  const [actorInput, setActorInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [syncingTmdb, setSyncingTmdb] = useState(false);

  const handleSyncTmdb = async () => {
    setSyncingTmdb(true);
    try {
      const res = await fetch(`${process.env.BACKEND}/tmdb/import`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({ region: "IN" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "TMDB import failed");
      toast.success(
        data.importedCount > 0
          ? `Imported ${data.importedCount} live movies from TMDB!`
          : "Catalog is already up to date with TMDB Now Playing."
      );
      if (data.importedCount > 0) onMovieAdded?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSyncingTmdb(false);
    }
  };

  const handleMovieInputChange = (e) => {
    const { name, value } = e.target;
    setMovieFormData({ ...movieFormData, [name]: value });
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
      setMovieFormData((prev) => ({ ...prev, poster: data.imageUrl }));
      toast.success("Poster uploaded!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleAddGenre = () => {
    if (
      genreInput.trim() !== "" &&
      !movieFormData.genres.includes(genreInput) &&
      movieFormData.genres.length < 3
    ) {
      setMovieFormData({
        ...movieFormData,
        genres: [...movieFormData.genres, genreInput.trim()],
      });
      setGenreInput("");
    }
  };

  const handleRemoveGenre = (index) => {
    const updatedGenres = [...movieFormData.genres];
    updatedGenres.splice(index, 1);
    setMovieFormData({ ...movieFormData, genres: updatedGenres });
  };

  const handleAddActor = () => {
    if (actorInput.trim() !== "") {
      setMovieFormData({
        ...movieFormData,
        actors: [...movieFormData.actors, actorInput.trim()],
      });
      setActorInput("");
    }
  };

  const handleRemoveActor = (index) => {
    const updatedActors = [...movieFormData.actors];
    updatedActors.splice(index, 1);
    setMovieFormData({ ...movieFormData, actors: updatedActors });
  };

  const handleMovieSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${process.env.BACKEND}/movies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({
          ...movieFormData,
          duration: Number(movieFormData.duration),
          releaseYear: Number(movieFormData.releaseYear),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to add movie");

      toast.success(`Movie "${movieFormData.title}" added!`);
      setMovieFormData({
        title: "",
        poster: "",
        genres: [],
        actors: [],
        writer: "",
        director: "",
        duration: 120,
        releaseYear: new Date().getFullYear(),
        description: "",
      });
      onMovieAdded?.();
    } catch (err) {
      toast.error(err.message || "Failed to add movie");
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-white">Add New Movie</h2>
        <button
          type="button"
          onClick={handleSyncTmdb}
          disabled={syncingTmdb}
          className="btn-secondary text-xs py-2"
        >
          <FaFilm className="text-emerald-400" />
          {syncingTmdb ? "Syncing TMDB..." : "Sync Live TMDB Now Playing"}
        </button>
      </div>
      <form onSubmit={handleMovieSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Movie Title</label>
            <input
              type="text"
              name="title"
              value={movieFormData.title}
              onChange={handleMovieInputChange}
              required
              className="field-input"
              placeholder="Enter movie title"
            />
          </div>
          <div>
            <label className="field-label">Poster URL or Upload</label>
            <div className="flex gap-2">
              <input
                type="url"
                name="poster"
                value={movieFormData.poster}
                onChange={handleMovieInputChange}
                required
                className="field-input flex-1"
                placeholder="https://..."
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
            <label className="field-label">Duration (minutes)</label>
            <input
              type="number"
              name="duration"
              value={movieFormData.duration}
              onChange={handleMovieInputChange}
              required
              min="1"
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Release Year</label>
            <input
              type="number"
              name="releaseYear"
              value={movieFormData.releaseYear}
              onChange={handleMovieInputChange}
              required
              min="1900"
              max={new Date().getFullYear() + 5}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Director</label>
            <input
              type="text"
              name="director"
              value={movieFormData.director}
              onChange={handleMovieInputChange}
              required
              className="field-input"
              placeholder="Director"
            />
          </div>
          <div>
            <label className="field-label">Writer</label>
            <input
              type="text"
              name="writer"
              value={movieFormData.writer}
              onChange={handleMovieInputChange}
              required
              className="field-input"
              placeholder="Writer"
            />
          </div>
        </div>

        <div>
          <label className="field-label">Genres (Up to 3)</label>
          <div className="flex gap-2 mb-2">
            <select
              value={genreInput}
              onChange={(e) => setGenreInput(e.target.value)}
              disabled={movieFormData.genres.length >= 3}
              className="field-input flex-1"
            >
              <option value="">Select genre</option>
              {movieGenres
                .filter((g) => !movieFormData.genres.includes(g))
                .map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={handleAddGenre}
              disabled={!genreInput || movieFormData.genres.length >= 3}
              className="btn-secondary"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {movieFormData.genres.map((genre, index) => (
              <span
                key={genre}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
              >
                {genre}
                <button
                  type="button"
                  onClick={() => handleRemoveGenre(index)}
                  className="hover:text-white cursor-pointer"
                >
                  <FaTimes />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div>
          <label className="field-label">Cast</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={actorInput}
              onChange={(e) => setActorInput(e.target.value)}
              className="field-input flex-1"
              placeholder="Enter actor name and click Add"
            />
            <button type="button" onClick={handleAddActor} className="btn-secondary">
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {movieFormData.actors.map((actor, index) => (
              <span
                key={`${actor}-${index}`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-white/5 text-zinc-200 border border-white/10"
              >
                {actor}
                <button
                  type="button"
                  onClick={() => handleRemoveActor(index)}
                  className="hover:text-rose-300 cursor-pointer"
                >
                  <FaTimes />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div>
          <label className="field-label">Description</label>
          <textarea
            name="description"
            value={movieFormData.description}
            onChange={handleMovieInputChange}
            required
            rows={4}
            className="field-input"
            placeholder="Enter movie synopsis"
          />
        </div>

        <button type="submit" className="btn-primary w-full py-3">
          Add Movie
        </button>
      </form>
    </div>
  );
};

export default MoviesAdd;
