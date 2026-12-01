import { useState } from "react";
import { Routes, Route, Link } from "react-router-dom";

import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import Footer from "./components/Footer";
import AiConcierge from "./components/AiConcierge";
import Home from "./components/Home";
import { ProtectedRoute, RoleRoute } from "./components/RouteGuards";

import Movies from "./pages/Movies";
import MovieDetails from "./pages/MovieDetails";
import TmdbMovieDetails from "./pages/TmdbMovieDetails";
import MovieTheatres from "./pages/MovieTheatres";
import TheatreSeats from "./pages/TheatreSeats";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import TicketSummary from "./pages/TicketSummary";
import Payments from "./pages/Payments";
import PaymentStatus from "./pages/PaymentStatus";
import MyBookings from "./pages/MyBookings";
import TransactionHistory from "./pages/TransactionHistory";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import DAuthCallback from "./pages/DAuthCallback";
import GoogleCallback from "./pages/GoogleCallback";
import OwnerDashboard from "./pages/OwnerDashboard";
import Admin from "./pages/Admin";

const NotFound = () => (
  <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
    <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
      404 • Route Not Found
    </p>
    <h1 className="text-4xl font-bold text-white">Page Not Found</h1>
    <p className="text-sm text-zinc-400 max-w-md">
      The show or page you&apos;re looking for doesn&apos;t exist or may have moved.
    </p>
    <Link to="/" className="btn-primary">
      Back to Discover
    </Link>
  </div>
);

const App = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#050807] text-zinc-100">
      <Header
        onOpenSidebar={() => setSidebarOpen(true)}
        onOpenAi={() => setAiOpen(true)}
      />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <AiConcierge
        open={aiOpen}
        onOpen={() => setAiOpen(true)}
        onClose={() => setAiOpen(false)}
      />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home onOpenAi={() => setAiOpen(true)} />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
          <Route path="/tmdb/:tmdbId" element={<TmdbMovieDetails />} />
          <Route path="/events" element={<Events />} />
          <Route path="/event/:id" element={<EventDetails />} />

          <Route path="/login" element={<Login />} />
          <Route path="/signin" element={<DAuthCallback />} />
          <Route path="/auth/google/callback" element={<GoogleCallback />} />

          <Route
            path="/movie-theatres"
            element={
              <ProtectedRoute>
                <MovieTheatres />
              </ProtectedRoute>
            }
          />
          <Route
            path="/theatre-seats"
            element={
              <ProtectedRoute>
                <TheatreSeats />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ticket-summary"
            element={
              <ProtectedRoute>
                <TicketSummary />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payments"
            element={
              <ProtectedRoute>
                <Payments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/payment-status"
            element={
              <ProtectedRoute>
                <PaymentStatus />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mybookings"
            element={
              <ProtectedRoute>
                <MyBookings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transaction-history"
            element={
              <ProtectedRoute>
                <TransactionHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner"
            element={
              <ProtectedRoute>
                <OwnerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleRoute allowedRoles={["admin"]}>
                <Admin />
              </RoleRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer onOpenAi={() => setAiOpen(true)} />
    </div>
  );
};

export default App;
