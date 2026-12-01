import { createRateLimiter, verifyJWT } from "../middleware.js";
import * as aiController from "../controllers/aiController.js";

const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many AI requests. Please pause a moment.",
});

export const setupAiRoutes = (router) => {
  router.post("/ai/concierge", aiLimiter, (req, res) =>
    aiController.aiConciergeController(req, res)
  );

  router.post("/ai/best-seats", aiLimiter, (req, res) =>
    aiController.aiBestSeatsController(req, res)
  );

  router.post("/ai/event-copy", verifyJWT, aiLimiter, (req, res) =>
    aiController.aiEventCopyController(req, res)
  );

  return router;
};
