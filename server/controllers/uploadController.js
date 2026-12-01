import multer from "multer";
import cloudinary from "cloudinary";

const ensureCloudinaryConfig = () => {
  const cloudName = process.env.CLOUD_NAME;
  const apiKey = process.env.API_KEY;
  const apiSecret = process.env.API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary credentials (CLOUD_NAME, API_KEY, API_SECRET) are missing in server/.env"
    );
  }

  cloudinary.v2.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
};

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error("Only JPG, PNG, and WebP images are allowed."));
    }
    cb(null, true);
  },
});

const uploadBufferToCloudinary = (buffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.v2.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });

export const uploadImageController = async (req, res) => {
  try {
    ensureCloudinaryConfig();

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        status: "error",
        error: "No file uploaded",
      });
    }

    const result = await uploadBufferToCloudinary(
      req.file.buffer,
      "ticket-master-uploads"
    );

    res.json({
      status: "success",
      imageUrl: result.secure_url,
    });
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    res.status(500).json({
      status: "error",
      error: error.message || "Failed to upload image",
    });
  }
};
