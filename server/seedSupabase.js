import dotenv from "dotenv";
import { getSupabase } from "./db/supabase.js";

dotenv.config({ path: new URL("./.env", import.meta.url) });
import { moviedata, theatres } from "../client/src/assets/moviedata.js";
import { eventdata } from "../client/src/assets/eventdata.js";

const runSeed = async () => {
  const supabase = getSupabase();

  console.log(`Seeding ${moviedata.length} movies...`);
  const movieRows = moviedata.map((m) => ({
    id: m.id,
    title: m.title.trim(),
    poster: m.poster?.trim() || "",
    genres: m.genres || [],
    actors: m.actors || [],
    writer: m.writer || "",
    director: m.director || "",
    duration: Number(m.duration) || 120,
    release_year: Number(m.releaseYear) || 2024,
    description: m.description || "",
  }));
  const { error: mErr } = await supabase
    .from("movies")
    .upsert(movieRows, { onConflict: "id" });
  if (mErr) throw mErr;

  console.log(`Seeding ${eventdata.length} events...`);
  const eventRows = eventdata.map((e) => ({
    id: e.id,
    title: e.title.trim(),
    poster: e.poster?.trim() || "",
    city: e.city || "",
    venue: e.venue || "",
    timeframe: e.timeframe || "",
    description: e.description || "",
    type: e.type || "",
    organizer: e.organizer || "",
    price: Number(e.price) || 0,
  }));
  const { error: eErr } = await supabase
    .from("events")
    .upsert(eventRows, { onConflict: "id" });
  if (eErr) throw eErr;

  if (Array.isArray(theatres) && theatres.length > 0) {
    console.log(`Seeding ${theatres.length} venues...`);
    const venueRows = theatres.map((t, index) => ({
      id: index + 1,
      name: t.name,
      city: "Vijayawada",
      location: t.location,
      slots: t.slots || [],
    }));
    const { error: vErr } = await supabase
      .from("venues")
      .upsert(venueRows, { onConflict: "id" });
    if (vErr) throw vErr;
  }

  console.log("Supabase catalog seed complete!");
};

runSeed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});

