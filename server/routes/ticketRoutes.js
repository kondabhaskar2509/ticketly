import { requireRole, verifyJWT } from "../middleware.js";
import * as ticketController from "../controllers/ticketController.js";

export const setupTicketRoutes = (router) => {
  router.post("/bookings", verifyJWT, (req, res) =>
    ticketController.createBookingController(req, res)
  );

  router.get("/bookings/user/:email", verifyJWT, (req, res) =>
    ticketController.getUserBookingsController(req, res)
  );

  router.get(
    "/bookings/owner/all",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => ticketController.getOwnerBookingsController(req, res)
  );

  router.get(
    "/bookings/admin/all",
    verifyJWT,
    requireRole("admin"),
    (req, res) => ticketController.getAllBookingsController(req, res)
  );

  router.get("/bookings/:id", verifyJWT, (req, res) =>
    ticketController.getBookingController(req, res)
  );

  router.put("/eventbooking/:id", verifyJWT, (req, res) =>
    ticketController.updateEventBookingController(req, res)
  );

  router.put("/bookings/:id/cancel", verifyJWT, (req, res) =>
    ticketController.cancelBookingController(req, res)
  );

  router.post(
    "/bookings/:id/checkin",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => ticketController.checkinBookingController(req, res)
  );

  return router;
};
