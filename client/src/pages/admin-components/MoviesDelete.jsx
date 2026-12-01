import { useEffect, useState } from "react";
import { FaTrash } from "react-icons/fa";
import { useToast } from "../../context/toast-context";

const MoviesDelete = () => {
  const toast = useToast();
  const [moviedata, setMoviedata] = useState([]);

  useEffect(() => {
    fetch(`${process.env.BACKEND}/movies`)
      .then((res) => res.json())
      .then((data) => setMoviedata(Array.isArray(data) ? data : []))
      .catch(() => setMoviedata([]));
  }, []);

  const handleDeleteMovie = async (movie) => {
    const ok = await toast.confirm({
      title: "Delete Movie",
      message: `Remove "${movie.title}" from the catalog?`,
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;

    try {
      const response = await fetch(`${process.env.BACKEND}/movies/${movie.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });
      if (!response.ok) throw new Error();
      setMoviedata((prev) => prev.filter((m) => m.id !== movie.id));
      toast.success("Movie deleted");
    } catch {
      toast.error("Failed to delete movie");
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 space-y-4">
      <h2 className="text-xl font-bold text-white">
        Manage Movies ({moviedata.length})
      </h2>
      <div className="divide-y divide-white/10">
        {moviedata.map((movie) => (
          <div
            key={movie.id}
            className="flex items-center justify-between py-3 gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={movie.poster}
                alt={movie.title}
                className="w-10 h-14 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="font-semibold text-white truncate">{movie.title}</p>
                <p className="text-xs text-zinc-400">
                  {movie.releaseYear} • {movie.duration} min
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDeleteMovie(movie)}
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

export default MoviesDelete;
