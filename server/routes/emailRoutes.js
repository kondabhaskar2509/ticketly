import { verifyJWT } from "../middleware.js";
import * as emailController from "../controllers/emailController.js";

export const setupEmailRoutes = (router) => {
  router.post("/send-mail", verifyJWT, (req, res) =>
    emailController.sendMailController(req, res)
  );

  return router;
};
