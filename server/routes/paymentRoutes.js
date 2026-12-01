import { createRateLimiter, requireRole, verifyJWT } from "../middleware.js";
import * as paymentController from "../controllers/paymentController.js";

const paymentLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: "Too many payment attempts. Please wait a minute and try again.",
});

export const setupPaymentRoutes = (router) => {
  router.post("/create-payment-link", verifyJWT, paymentLimiter, (req, res) =>
    paymentController.createPaymentLinkController(req, res)
  );

  router.post("/cashfree-webhook", (req, res) =>
    paymentController.cashfreeWebhookController(req, res)
  );

  router.get("/payments/booking/:bookingId", verifyJWT, (req, res) =>
    paymentController.getPaymentByBookingController(req, res)
  );

  router.get("/payments/user/:email", verifyJWT, (req, res) =>
    paymentController.getUserPaymentsController(req, res)
  );

  router.get(
    "/payments/owner/all",
    verifyJWT,
    requireRole("owner", "admin"),
    (req, res) => paymentController.getOwnerPaymentsController(req, res)
  );

  router.get(
    "/payments/admin/all",
    verifyJWT,
    requireRole("admin"),
    (req, res) => paymentController.getAllPaymentsController(req, res)
  );

  router.put("/updatestatus/:bookingId", verifyJWT, (req, res) =>
    paymentController.updatePaymentStatusController(req, res)
  );

  return router;
};
