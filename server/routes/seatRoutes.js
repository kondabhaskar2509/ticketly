import * as seatController from "../controllers/seatController.js";

export const setupSeatRoutes = (router) => {
  router.get("/seats", (req, res) =>
    seatController.getShowSeatsController(req, res)
  );
  return router;
};
