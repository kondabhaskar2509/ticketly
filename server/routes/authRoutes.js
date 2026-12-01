import { createRateLimiter, requireRole, verifyJWT } from "../middleware.js";
import * as authController from "../controllers/authController.js";

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many sign-in attempts. Please try again shortly.",
});

export const setupAuthRoutes = (router) => {
  router.post("/google-signin", authLimiter, (req, res) =>
    authController.googleSigninController(req, res)
  );

  router.post("/signin", authLimiter, (req, res) =>
    authController.dAuthSigninController(req, res)
  );

  router.post("/verify-token", (req, res) =>
    authController.verifyTokenController(req, res)
  );

  router.post("/profile", verifyJWT, (req, res) =>
    authController.getProfileController(req, res)
  );

  router.post("/profile-image", verifyJWT, (req, res) =>
    authController.updateProfileImageController(req, res)
  );

  router.post("/owner/request", verifyJWT, (req, res) =>
    authController.requestOwnerAccessController(req, res)
  );

  router.get("/admin/users", verifyJWT, requireRole("admin"), (req, res) =>
    authController.adminListUsersController(req, res)
  );

  router.post(
    "/admin/owner-status",
    verifyJWT,
    requireRole("admin"),
    (req, res) => authController.adminUpdateOwnerStatusController(req, res)
  );

  return router;
};
