import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth-context";

export const ProtectedRoute = ({ children }) => {
  const { status, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (status !== "success") {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
};

export const RoleRoute = ({ allowedRoles, children }) => {
  const { status, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (status !== "success") {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const userRole = user?.role || "customer";
  if (!allowedRoles.includes(userRole)) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="glass-panel max-w-md w-full rounded-2xl p-8 text-center space-y-4">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Access Restricted
          </p>
          <h2 className="text-2xl font-bold text-white">
            Insufficient Permissions
          </h2>
          <p className="text-sm text-zinc-400">
            This dashboard requires {allowedRoles.join(" or ")} access.
          </p>
        </div>
      </div>
    );
  }

  return children;
};

