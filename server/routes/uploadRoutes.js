import { verifyJWT } from "../middleware.js";
import {
  upload,
  uploadImageController,
} from "../controllers/uploadController.js";

export const setupUploadRoutes = (router) => {
  router.post("/upload", verifyJWT, (req, res) => {
    upload.single("image")(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          status: "error",
          error: err.message || "Invalid image upload",
        });
      }
      uploadImageController(req, res);
    });
  });

  return router;
};
