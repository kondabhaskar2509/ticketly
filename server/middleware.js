import jwt from "jsonwebtoken";
import { getSupabase } from "./db/supabase.js";

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required.");
  }
  return secret;
};

export const getAdminEmails = () =>
  (process.env.ADMIN_EMAIL || "kondabhaskar2509@gmail.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const getAdminEmail = () => getAdminEmails()[0] || "kondabhaskar2509@gmail.com";

export const isAdminEmail = (email) =>
  Boolean(email && getAdminEmails().includes(email.trim().toLowerCase()));

export const verifyJWT = (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ status: "error", error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ status: "error", error: "Invalid token format" });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ status: "error", error: "Invalid or expired token" });
  }
};

export const requireRole = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!req.user?.email) {
        return res.status(401).json({ status: "error", error: "Unauthorized" });
      }

      const supabase = getSupabase();
      const { data: user, error } = await supabase
        .from("users")
        .select("*")
        .eq("email", req.user.email.toLowerCase())
        .maybeSingle();

      if (error || !user) {
        return res.status(401).json({ status: "error", error: "User not found" });
      }

      const effectiveRole = isAdminEmail(user.email)
        ? "admin"
        : user.role || "customer";

      if (!allowedRoles.includes(effectiveRole)) {
        return res.status(403).json({
          status: "error",
          error: "Forbidden: insufficient permissions",
        });
      }

      req.userRecord = { ...user, role: effectiveRole };
      next();
    } catch (err) {
      console.error("Role verification error:", err);
      return res.status(500).json({ status: "error", error: "Authorization check failed" });
    }
  };
};

export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests. Please try again later.",
} = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.headers["x-forwarded-for"] || "unknown";
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ status: "error", error: message });
    }

    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (now > v.resetAt) hits.delete(k);
      }
    }

    next();
  };
};

export const securityHeaders = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
};
