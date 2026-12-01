import { requireRole, verifyJWT } from "../middleware.js";
import * as dataController from "../controllers/dataController.js";

export const setupDataRoutes = (router) => {
  router.get("/movies", (req, res) =>
    dataController.getMoviesController(req, res)
  );

  router.get(
    "/owner/movies",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => dataController.getOwnerMoviesController(req, res)
  );

  router.get("/movies/:id", (req, res) =>
    dataController.getMovieByIdController(req, res)
  );

  router.get("/events", (req, res) =>
    dataController.getEventsController(req, res)
  );

  router.get("/events/:id", (req, res) =>
    dataController.getEventByIdController(req, res)
  );

  router.get("/venues", (req, res) =>
    dataController.getVenuesController(req, res)
  );

  // Public TMDB Charts & Reviews
  router.get("/tmdb/charts", (req, res) =>
    dataController.getTmdbChartsController(req, res)
  );

  router.get("/tmdb/reviews", (req, res) =>
    dataController.getTmdbReviewsByTitleController(req, res)
  );

  router.get("/tmdb/movie/:tmdbId", (req, res) =>
    dataController.getTmdbMovieDetailsController(req, res)
  );

  router.post("/tmdb/book", verifyJWT, (req, res) =>
    dataController.bookTmdbMovieController(req, res)
  );

  // Movies: Owner & Admin management (deletion scoped by ownership for owners)
  router.post("/movies", verifyJWT, requireRole("owner", "admin"), (req, res) =>
    dataController.createMovieController(req, res)
  );

  router.delete(
    "/movies/:id",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => dataController.deleteMovieController(req, res)
  );

  router.get(
    "/tmdb/now-playing",
    verifyJWT,
    requireRole("admin"),
    (req, res) => dataController.getTmdbNowPlayingController(req, res)
  );

  router.post("/tmdb/import", verifyJWT, requireRole("admin"), (req, res) =>
    dataController.importTmdbNowPlayingController(req, res)
  );

  router.get(
    "/owner/events",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => dataController.getOwnerEventsController(req, res)
  );

  router.post(
    "/events",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => dataController.createEventController(req, res)
  );

  router.delete(
    "/events/:id",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => dataController.deleteEventController(req, res)
  );

  router.post(
    "/venues",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => dataController.createVenueController(req, res)
  );

  router.delete(
    "/venues/:id",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => dataController.deleteVenueController(req, res)
  );

  return router;
};
