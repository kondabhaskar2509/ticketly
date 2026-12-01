import jwt from "jsonwebtoken";
import { getSupabase } from "../db/supabase.js";
import { getJwtSecret, isAdminEmail } from "../middleware.js";

const JWT_EXPIRY = "24h";

const getEffectiveRole = (user) => {
  if (!user) return "customer";
  if (isAdminEmail(user.email)) return "admin";
  return user.role || "customer";
};

const formatUserPayload = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  authProvider: user.auth_provider || "google",
  role: getEffectiveRole(user),
  ownerStatus:
    getEffectiveRole(user) === "admin"
      ? "approved"
      : user.owner_status || "none",
  ownerProfile: user.owner_profile || null,
  profileImage: user.profile_image || null,
});

const signUserToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: getEffectiveRole(user),
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRY }
  );

const upsertOAuthUser = async ({ email, name, authProvider, profileImage }) => {
  const supabase = getSupabase();
  const normalizedEmail = email.trim().toLowerCase();

  const { data: existing, error: fetchErr } = await supabase
    .from("users")
    .select("*")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (fetchErr) throw fetchErr;

  if (existing) {
    if (!existing.profile_image && profileImage) {
      const { data: updated, error: updErr } = await supabase
        .from("users")
        .update({ profile_image: profileImage })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (!updErr && updated) return updated;
    }
    return existing;
  }

  const role = isAdminEmail(normalizedEmail) ? "admin" : "customer";
  const { data: created, error: insertErr } = await supabase
    .from("users")
    .insert({
      email: normalizedEmail,
      name: name?.trim() || normalizedEmail.split("@")[0],
      auth_provider: authProvider,
      role,
      owner_status: role === "admin" ? "approved" : "none",
      profile_image: profileImage || null,
    })
    .select("*")
    .single();

  if (insertErr) throw insertErr;
  return created;
};

export const googleSigninController = async (req, res) => {
  try {
    const { code, accessToken, redirectUri } = req.body || {};

    let email = null;
    let name = null;
    let profileImage = null;

    if (code) {
      const resolvedRedirect =
        redirectUri ||
        process.env.GOOGLE_REDIRECT_URI ||
        `${process.env.FRONTEND}/auth/google/callback`;

      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          redirect_uri: resolvedRedirect,
          grant_type: "authorization_code",
        }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        return res.status(400).json({
          status: "error",
          error:
            tokenData.error_description ||
            tokenData.error ||
            "Failed to exchange Google authorization code",
        });
      }

      const userRes = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        }
      );

      const googleUser = await userRes.json();
      if (!userRes.ok || !googleUser.email) {
        return res.status(400).json({
          status: "error",
          error: "Failed to fetch Google user profile",
        });
      }

      email = googleUser.email;
      name = googleUser.name || googleUser.given_name || email.split("@")[0];
      profileImage = googleUser.picture || null;
    } else if (accessToken) {
      const supabase = getSupabase();
      const { data: authData, error: authError } = await supabase.auth.getUser(
        accessToken
      );

      if (authError || !authData?.user?.email) {
        return res.status(401).json({
          status: "error",
          error: "Invalid or expired Google session",
        });
      }

      const supaUser = authData.user;
      const meta = supaUser.user_metadata || {};
      email = supaUser.email;
      name = meta.full_name || meta.name || email.split("@")[0];
      profileImage = meta.avatar_url || meta.picture || null;
    } else {
      return res.status(400).json({
        status: "error",
        error: "Google authorization code or access token is required",
      });
    }

    const user = await upsertOAuthUser({
      email,
      name,
      authProvider: "google",
      profileImage,
    });

    const token = signUserToken(user);
    res.json({
      status: "success",
      user: formatUserPayload(user),
      token,
    });
  } catch (e) {
    console.error("Google signin error:", e);
    res.status(500).json({ status: "error", error: "Google sign-in failed" });
  }
};

export const dAuthSigninController = async (req, res) => {
  try {
    const { code } = req.body || {};
    if (!code) {
      return res
        .status(400)
        .json({ status: "error", error: "Authorization code is required" });
    }

    const tokenRes = await fetch(
      "https://auth.delta.nitt.edu/api/oauth/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.DAUTH_CLIENT_ID,
          client_secret: process.env.DAUTH_CLIENT_SECRET,
          grant_type: "authorization_code",
          code,
          redirect_uri: process.env.DAUTH_REDIRECT_URI,
        }),
      }
    );

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res
        .status(400)
        .json({ status: "error", error: "Failed to get DAuth access token" });
    }

    const userRes = await fetch(
      "https://auth.delta.nitt.edu/api/resources/user",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );

    const userData = await userRes.json();
    if (!userData.email || !userData.name) {
      return res
        .status(400)
        .json({ status: "error", error: "Invalid user data from DAuth" });
    }

    const user = await upsertOAuthUser({
      email: userData.email,
      name: userData.name,
      authProvider: "dauth",
      profileImage: null,
    });

    const token = signUserToken(user);
    res.json({
      status: "success",
      user: formatUserPayload(user),
      token,
    });
  } catch (e) {
    console.error("DAuth signin error:", e);
    res.status(500).json({ status: "error", error: "DAuth sign-in failed" });
  }
};

export const verifyTokenController = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        status: "error",
        error: "Authorization token is required",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, getJwtSecret());

    const supabase = getSupabase();
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", decoded.email.toLowerCase())
      .maybeSingle();

    if (error || !user) {
      return res.status(404).json({
        status: "error",
        error: "User not found",
      });
    }

    return res.json({
      status: "success",
      user: formatUserPayload(user),
    });
  } catch {
    return res.status(401).json({
      status: "error",
      error: "Invalid or expired token",
    });
  }
};

export const getProfileController = async (req, res) => {
  try {
    const email = req.user?.email?.toLowerCase();
    if (!email) {
      return res.status(401).json({ status: "error", error: "Unauthorized" });
    }

    const supabase = getSupabase();
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (error || !user) {
      return res.status(404).json({ status: "error", error: "User not found" });
    }

    return res.json({
      status: "success",
      user: formatUserPayload(user),
    });
  } catch {
    res.status(500).json({ status: "error", error: "Failed to load profile" });
  }
};

export const updateProfileImageController = async (req, res) => {
  try {
    const email = req.user?.email?.toLowerCase();
    const { imageUrl } = req.body || {};

    if (!email) {
      return res.status(401).json({ status: "error", error: "Unauthorized" });
    }

    const supabase = getSupabase();
    const { data: updated, error } = await supabase
      .from("users")
      .update({ profile_image: imageUrl || null })
      .eq("email", email)
      .select("*")
      .maybeSingle();

    if (error) throw error;

    res.json({
      status: "success",
      user: updated ? formatUserPayload(updated) : null,
    });
  } catch (e) {
    console.error("Profile image update error:", e);
    res
      .status(500)
      .json({ status: "error", error: "Failed to update profile image" });
  }
};

export const requestOwnerAccessController = async (req, res) => {
  try {
    const email = req.user?.email?.toLowerCase();
    const { organizationName, city, phone } = req.body || {};

    if (!organizationName?.trim() || !city?.trim()) {
      return res.status(400).json({
        status: "error",
        error: "Organization/Venue name and city are required",
      });
    }

    const supabase = getSupabase();
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (error || !user) {
      return res.status(404).json({ status: "error", error: "User not found" });
    }

    if (getEffectiveRole(user) === "admin" || getEffectiveRole(user) === "owner") {
      return res.json({ status: "success", user: formatUserPayload(user) });
    }

    const { data: updated, error: updErr } = await supabase
      .from("users")
      .update({
        owner_status: "pending",
        owner_profile: {
          organizationName: organizationName.trim(),
          city: city.trim(),
          phone: (phone || "").trim(),
          requestedAt: new Date().toISOString(),
        },
      })
      .eq("id", user.id)
      .select("*")
      .single();

    if (updErr) throw updErr;

    res.json({
      status: "success",
      user: formatUserPayload(updated),
    });
  } catch (e) {
    console.error("Owner request error:", e);
    res
      .status(500)
      .json({ status: "error", error: "Failed to submit partner request" });
  }
};

export const adminListUsersController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json((data || []).map(formatUserPayload));
  } catch (e) {
    console.error("Admin list users error:", e);
    res.status(500).json({ status: "error", error: "Failed to fetch users" });
  }
};

export const adminUpdateOwnerStatusController = async (req, res) => {
  try {
    const { email, action } = req.body || {};
    if (!email || !["approve", "reject"].includes(action)) {
      return res.status(400).json({
        status: "error",
        error: "Valid user email and action (approve/reject) are required",
      });
    }

    const targetEmail = email.trim().toLowerCase();
    if (isAdminEmail(targetEmail)) {
      return res.status(400).json({
        status: "error",
        error: "Cannot change super admin role",
      });
    }

    const supabase = getSupabase();
    const { data: target, error: findErr } = await supabase
      .from("users")
      .select("*")
      .eq("email", targetEmail)
      .maybeSingle();

    if (findErr || !target) {
      return res.status(404).json({ status: "error", error: "User not found" });
    }

    const nextRole = action === "approve" ? "owner" : "customer";
    const nextStatus = action === "approve" ? "approved" : "rejected";

    const { data: updated, error: updErr } = await supabase
      .from("users")
      .update({ role: nextRole, owner_status: nextStatus })
      .eq("id", target.id)
      .select("*")
      .single();

    if (updErr) throw updErr;
    res.json({ status: "success", user: formatUserPayload(updated) });
  } catch (e) {
    console.error("Update owner status error:", e);
    res
      .status(500)
      .json({ status: "error", error: "Failed to update partner status" });
  }
};
