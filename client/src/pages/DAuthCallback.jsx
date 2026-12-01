import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";

const DAuthCallback = () => {
  const { persistSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hasFetched = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const code = queryParams.get("code");
    const state = queryParams.get("state");
    const expectedState = sessionStorage.getItem("oauth_state");

    if (!code) {
      setError("Missing authorization code from DAuth.");
      return;
    }

    if (expectedState && state && expectedState !== state) {
      setError("OAuth state mismatch. Please try signing in again.");
      return;
    }

    if (hasFetched.current) return;
    hasFetched.current = true;
    sessionStorage.removeItem("oauth_state");

    fetch(`${process.env.BACKEND}/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, state }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success" && data.user && data.token) {
          persistSession(data.user, data.token);
          navigate("/profile", { replace: true });
        } else {
          setError(data.error || "DAuth sign-in failed.");
        }
      })
      .catch(() => setError("Network error completing DAuth sign-in."));
  }, [location.search, navigate, persistSession]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4">
      <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center space-y-4">
        {error ? (
          <>
            <h2 className="text-xl font-bold text-rose-300">Sign-In Failed</h2>
            <p className="text-sm text-zinc-400">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="btn-primary"
            >
              Back to Login
            </button>
          </>
        ) : (
          <>
            <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin mx-auto" />
            <h2 className="text-xl font-bold text-white">
              Completing DAuth Sign-In...
            </h2>
          </>
        )}
      </div>
    </div>
  );
};

export default DAuthCallback;
