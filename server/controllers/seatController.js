import { getSupabase } from "../db/supabase.js";

const HOLD_TTL_MS = 10 * 60 * 1000;
const liveHolds = new Map();

const pruneExpiredHolds = (showKey) => {
  const showMap = liveHolds.get(showKey);
  if (!showMap) return [];
  const now = Date.now();
  for (const [seat, info] of showMap.entries()) {
    if (info.expiresAt <= now) {
      showMap.delete(seat);
    }
  }
  if (showMap.size === 0) {
    liveHolds.delete(showKey);
    return [];
  }
  return Array.from(showMap.entries()).map(([seat, info]) => ({
    seat,
    holderEmail: info.userEmail || null,
    socketId: info.socketId,
    expiresAt: info.expiresAt,
  }));
};

export const setSocketSeatsHold = ({ showKey, seats, socketId, userEmail }) => {
  if (!showKey) return [];
  const existingMap = liveHolds.get(showKey) || new Map();
  for (const [seat, info] of existingMap.entries()) {
    if (info.socketId === socketId) {
      existingMap.delete(seat);
    }
  }
  const now = Date.now();
  if (Array.isArray(seats)) {
    for (const seat of seats) {
      const prev = existingMap.get(seat);
      if (!prev || prev.expiresAt <= now || prev.socketId === socketId) {
        existingMap.set(seat, {
          socketId,
          userEmail,
          expiresAt: now + HOLD_TTL_MS,
        });
      }
    }
  }
  if (existingMap.size > 0) {
    liveHolds.set(showKey, existingMap);
  } else {
    liveHolds.delete(showKey);
  }
  return pruneExpiredHolds(showKey);
};

export const releaseSocketHolds = (socketId) => {
  const affectedShows = [];
  for (const [showKey, showMap] of liveHolds.entries()) {
    let changed = false;
    for (const [seat, info] of showMap.entries()) {
      if (info.socketId === socketId) {
        showMap.delete(seat);
        changed = true;
      }
    }
    if (changed) {
      affectedShows.push({ showKey, heldSeats: pruneExpiredHolds(showKey) });
    }
  }
  return affectedShows;
};

export const getLiveHeldSeats = (showKey) => pruneExpiredHolds(showKey);

export const getBookedSeatsForShow = async (showKey) => {
  if (!showKey) return [];
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("seats")
    .select("booked_seats")
    .eq("show_key", showKey)
    .maybeSingle();

  if (error) {
    console.error("Error fetching booked seats:", error);
    return [];
  }
  return Array.isArray(data?.booked_seats) ? data.booked_seats : [];
};

export const markSeatsAsBooked = async (showKey, seats) => {
  if (!showKey || !Array.isArray(seats) || seats.length === 0) return;

  const supabase = getSupabase();
  const existing = await getBookedSeatsForShow(showKey);
  const merged = Array.from(new Set([...existing, ...seats]));

  const { error } = await supabase.from("seats").upsert(
    {
      show_key: showKey,
      booked_seats: merged,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "show_key" }
  );

  if (error) {
    console.error("Error persisting booked seats:", error);
  }

  const showMap = liveHolds.get(showKey);
  if (showMap) {
    for (const seat of seats) showMap.delete(seat);
  }
};

export const getShowSeatsController = async (req, res) => {
  try {
    const { showKey } = req.query;
    if (!showKey) {
      return res.status(400).json({ error: "showKey query parameter is required" });
    }
    const bookedSeats = await getBookedSeatsForShow(showKey);
    const heldSeats = getLiveHeldSeats(showKey);
    res.json({ showKey, bookedSeats, heldSeats });
  } catch (error) {
    console.error("Error fetching seats:", error);
    res.status(500).json({ error: "Failed to fetch seats" });
  }
};
