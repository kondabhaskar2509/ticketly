import { useState } from "react";
import { FaGoogle, FaLock, FaShieldAlt, FaUniversity } from "react-icons/fa";
import { getSupabaseClient } from "../lib/supabase";
import { useToast } from "../context/toast-context";

const generateRandomString = (length = 16) => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const Login = () => {
  const toast = useToast();
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    const redirectUri = `${
      process.env.FRONTEND || window.location.origin
    }/auth/google/callback`;

    if (process.env.GOOGLE_CLIENT_ID) {
      setGoogleLoading(true);
      const state = generateRandomString(16);
      sessionStorage.setItem("google_oauth_state", state);
      const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
        process.env.GOOGLE_CLIENT_ID
      )}&redirect_uri=${encodeURIComponent(
        redirectUri
      )}&response_type=code&scope=${encodeURIComponent(
        "openid email profile"
      )}&access_type=offline&prompt=select_account&state=${encodeURIComponent(
        state
      )}`;
      window.location.href = url;
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      toast.error(
        "Google Client ID or Supabase Anon Key is not configured in client/.env."
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUri,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      toast.error(err.message || "Could not start Google sign-in");
      setGoogleLoading(false);
    }
  };

  const handleDAuth = () => {
    if (!process.env.CLIENT_ID) {
      toast.error("DAuth CLIENT_ID is not configured.");
      return;
    }
    const state = generateRandomString(16);
    const nonce = generateRandomString(16);
    sessionStorage.setItem("oauth_state", state);
    const url = `https://auth.delta.nitt.edu/authorize?client_id=${encodeURIComponent(
      process.env.CLIENT_ID
    )}&redirect_uri=${encodeURIComponent(
      `${process.env.FRONTEND || window.location.origin}/signin`
    )}&response_type=code&grant_type=authorization_code&scope=${encodeURIComponent(
      "email openid profile user"
    )}&state=${state}&nonce=${nonce}`;
    window.location.href = url;
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-grid-emerald relative overflow-hidden">
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[460px] h-[360px] rounded-full bg-emerald-500/15 blur-[120px]" />

      <div className="relative z-10 glass-panel rounded-3xl p-8 sm:p-10 w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 items-center justify-center text-emerald-400 mx-auto">
            <FaLock className="text-lg" />
          </span>
          <h1 className="text-3xl font-bold text-white">Sign in to Ticketly</h1>
          <p className="text-sm text-zinc-400">
            Instant access with verified SSO—no separate password needed.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            className="btn-primary w-full py-3.5 text-base"
          >
            <FaGoogle />
            {googleLoading ? "Connecting to Google..." : "Continue with Google"}
          </button>

          <button
            type="button"
            onClick={handleDAuth}
            className="btn-secondary w-full py-3.5 text-base"
          >
            <FaUniversity className="text-emerald-400" />
            Continue with DAuth
          </button>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-start gap-2.5 text-xs text-zinc-400 leading-relaxed">
          <FaShieldAlt className="text-emerald-400 shrink-0 mt-0.5" />
          <p>
            Your account is automatically created on first sign-in using Google
            or DAuth via Supabase &amp; JWT verification.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
