import dotenv from "dotenv";
import express from "express";

dotenv.config({ path: new URL("./.env", import.meta.url) });
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";

import { getSupabase } from "./db/supabase.js";
import { getJwtSecret, securityHeaders } from "./middleware.js";
import { setupAuthRoutes } from "./routes/authRoutes.js";
import { setupTicketRoutes } from "./routes/ticketRoutes.js";
import { setupPaymentRoutes } from "./routes/paymentRoutes.js";
import { setupDataRoutes } from "./routes/dataRoutes.js";
import { setupUploadRoutes } from "./routes/uploadRoutes.js";
import { setupEmailRoutes } from "./routes/emailRoutes.js";
import { setupSeatRoutes } from "./routes/seatRoutes.js";
import { setupAiRoutes } from "./routes/aiRoutes.js";
import { syncTmdbNowPlaying } from "./controllers/dataController.js";
import {
  getLiveHeldSeats,
  releaseSocketHolds,
  setSocketSeatsHold,
} from "./controllers/seatController.js";

getJwtSecret();
getSupabase();

const app = express();
const server = createServer(app);

const allowedOrigins = (process.env.FRONTEND || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  socket.on("join_show", ({ showKey }) => {
    if (!showKey) return;
    socket.join(showKey);
    socket.emit("seats_updated", {
      showKey,
      heldSeats: getLiveHeldSeats(showKey),
    });
  });

  socket.on("hold_seats", ({ showKey, seats, userEmail }) => {
    if (!showKey) return;
    const heldSeats = setSocketSeatsHold({
      showKey,
      seats,
      socketId: socket.id,
      userEmail,
    });
    io.to(showKey).emit("seats_updated", { showKey, heldSeats });
  });

  socket.on("disconnect", () => {
    const affected = releaseSocketHolds(socket.id);
    for (const item of affected) {
      io.to(item.showKey).emit("seats_updated", item);
    }
  });
});

const port = process.env.PORT || 5000;

app.use(securityHeaders);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
  res.json({ status: "ok", database: "supabase" });
});

const router = express.Router();
setupAuthRoutes(router);
setupTicketRoutes(router);
setupPaymentRoutes(router);
setupDataRoutes(router);
setupSeatRoutes(router);
setupUploadRoutes(router);
setupEmailRoutes(router);
setupAiRoutes(router);

app.use("/", router);

server.listen(port, () => {
  console.log(`Server listening on port ${port} (Supabase backend)`);
  syncTmdbNowPlaying({ region: "IN", limit: 10, createdBy: "tmdb-auto" })
    .then((res) => {
      if (res.importedCount > 0) {
        console.log(`Synced ${res.importedCount} live TMDB Now Playing movies.`);
      }
    })
    .catch((err) => {
      console.warn("TMDB startup sync skipped:", err.message);
    });
});
