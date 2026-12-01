import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getSupabaseClient } from "../lib/supabase";
import { useAuth } from "../context/auth-context";

const GoogleCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { persistSession } = useAuth();
  const hasExchanged = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const oauthError = params.get("error_description") || params.get("error");
    if (oauthError) {
      setError(`Google sign-in error: ${oauthError}`);
      return;
    }

    const code = params.get("code");
    const state = params.get("state");
    const expectedState = sessionStorage.getItem("google_oauth_state");

    if (expectedState && state && expectedState !== state) {
      setError("Google OAuth state mismatch. Please try signing in again.");
      return;
    }

    if (hasExchanged.current) return;
    hasExchanged.current = true;
    sessionStorage.removeItem("google_oauth_state");

    const finishGoogleLogin = async () => {
      try {
        if (code && process.env.GOOGLE_CLIENT_ID) {
          const redirectUri = `${
            process.env.FRONTEND || window.location.origin
          }/auth/google/callback`;

          const res = await fetch(`${process.env.BACKEND}/google-signin`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, redirectUri }),
          });
          const data = await res.json();
          if (!res.ok || data.status !== "success" || !data.user || !data.token) {
            throw new Error(data.error || "Google sign-in verification failed.");
          }
          persistSession(data.user, data.token);
          navigate("/profile", { replace: true });
          return;
        }

        const supabase = getSupabaseClient();
        if (!supabase) {
          throw new Error("Missing authorization code or Supabase configuration.");
        }

        if (code) {
          const { error: exchangeErr } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeErr) throw exchangeErr;
        }

        const { data: sessionData, error: sessionErr } =
          await supabase.auth.getSession();
        if (sessionErr) throw sessionErr;

        const accessToken = sessionData?.session?.access_token;
        if (!accessToken) {
          throw new Error("No Google session returned.");
        }

        const res = await fetch(`${process.env.BACKEND}/google-signin`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken }),
        });
        const data = await res.json();
        if (!res.ok || data.status !== "success" || !data.user || !data.token) {
          throw new Error(data.error || "Google sign-in verification failed.");
        }

        persistSession(data.user, data.token);
        navigate("/profile", { replace: true });
      } catch (err) {
        setError(err.message || "Could not complete Google sign-in.");
      }
    };

    finishGoogleLogin();
  }, [location.search, navigate, persistSession]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4">
      <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center space-y-4">
        {error ? (
          <>
            <h2 className="text-xl font-bold text-rose-300">
              Google Sign-In Failed
            </h2>
            <p className="text-sm text-zinc-400">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="btn-primary"
            >
              Back to Sign In
            </button>
          </>
        ) : (
          <>
            <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin mx-auto" />
            <h2 className="text-xl font-bold text-white">
              Completing Google Sign-In...
            </h2>
          </>
        )}
      </div>
    </div>
  );
};

export default GoogleCallback;
