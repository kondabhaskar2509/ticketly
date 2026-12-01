import { getSupabase } from "../db/supabase.js";
import { mapEventRow, mapMovieRow, mapVenueRow } from "../utils/mappers.js";
import { SEAT_CATEGORIES, TOTAL_COLS, TOTAL_ROWS } from "../utils/pricing.js";
import { getBookedSeatsForShow, getLiveHeldSeats } from "./seatController.js";

const GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-flash-latest",
  "gemma-4-31b-it",
];

const scoreTokenMatches = (haystack, tokens) => {
  const lower = (haystack || "").toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (lower.includes(token)) score += 1;
  }
  return score;
};

const extractDurationLimit = (query) => {
  const hrMatch = /under\s+(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)/i.exec(query);
  if (hrMatch) return Math.round(Number(hrMatch[1]) * 60);
  const minMatch = /under\s+(\d+)\s*(?:min|mins|minutes)/i.exec(query);
  if (minMatch) return Number(minMatch[1]);
  return null;
};

const extractPriceLimit = (query) => {
  const match = /(?:under|below|less than)\s*(?:₹|rs\.?|inr)?\s*(\d+)/i.exec(
    query
  );
  return match ? Number(match[1]) : null;
};

const matchAppHelpFaq = (lowerQuery) => {
  if (/\b(qr|e-ticket|eticket|ticket pass|gate|check-?in|scan)\b/.test(lowerQuery)) {
    return "Once your booking is confirmed (PAID), go to **My Tickets** and click **View QR E-Ticket**. Show that QR pass or Booking ID at the venue gate—partners validate it directly in the Partner Hub.";
  }
  if (/\b(lock|hold|held|timer|10 min|minutes|double.?book)\b/.test(lowerQuery)) {
    return "When you click seats on the cinema map, Socket.io holds them live for **10 minutes** so nobody else can pick them while you finish Cashfree UPI checkout.";
  }
  if (/\b(partner|owner|host|venue|publish|create show|organizer)\b/.test(lowerQuery)) {
    return "Sign in and visit **Host Shows / Partner Hub** from your Profile or sidebar to apply as a venue or event organizer. Once an Admin approves your request, you can add theatres, publish shows, track revenue, and scan QR passes.";
  }
  if (/\b(login|sign.?in|google|dauth|password|account)\b/.test(lowerQuery)) {
    return "Ticketly uses passwordless Single Sign-On—just click **Continue with Google** or **Continue with DAuth** on the Sign In page and your account is ready automatically.";
  }
  if (/\b(pay|payment|cashfree|upi|refund|pending|cancel)\b/.test(lowerQuery)) {
    return "Movie and paid show tickets use secure server-verified Cashfree UPI links. If a payment stays Pending, you can resume or cancel it anytime from **My Tickets**.";
  }
  return null;
};

const callGeminiIfConfigured = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { text: null, modelUsed: null };

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.45, maxOutputTokens: 280 },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return { text, modelUsed: model };
    } catch {
      // Try next fallback model
    }
  }
  return { text: null, modelUsed: null };
};

export const aiConciergeController = async (req, res) => {
  try {
    const rawQuery = (req.body?.query || "").trim();
    if (!rawQuery) {
      return res.status(400).json({ error: "Please enter a question or search." });
    }

    const lowerQuery = rawQuery.toLowerCase();
    const faqReply = matchAppHelpFaq(lowerQuery);
    const isHelpQuestion =
      Boolean(faqReply) &&
      !/\b(movie|film|concert|fest|event|show|watch|book|chennai|madurai|coimbatore|sci-fi|action|comedy|horror|thriller)\b/.test(
        lowerQuery
      );

    if (isHelpQuestion) {
      const llmHelp = await callGeminiIfConfigured(
        `You are Poppy, the friendly, concise help assistant for Ticketly (a movie & live show ticketing app).
User asked: "${rawQuery}".
Facts about our app:
- Auth: Passwordless Google OAuth and DAuth SSO only.
- Seat holds: Live Socket.io seat locks last 10 minutes during checkout.
- Payments: Server-verified Cashfree UPI checkout; Pending tickets can be resumed or cancelled in My Tickets.
- QR Passes: Confirmed bookings have a digital QR E-Ticket in My Tickets verified by Owners at the gate.
- Partner Hub: Customers can request Partner access at /owner; once approved by Admin, they can publish shows, add venues, and scan tickets.
Reply in 2 short, friendly sentences.`
      );
      return res.json({
        reply: llmHelp.text || faqReply,
        recommendations: [],
        poweredBy: llmHelp.modelUsed || "poppy-help",
      });
    }

    const supabase = getSupabase();
    const [{ data: mRows }, { data: eRows }, { data: vRows }] = await Promise.all([
      supabase.from("movies").select("*"),
      supabase.from("events").select("*"),
      supabase.from("venues").select("*"),
    ]);

    const movies = (mRows || []).map(mapMovieRow);
    const events = (eRows || []).map(mapEventRow);
    const venues = (vRows || []).map(mapVenueRow);

    const tokens = lowerQuery
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(
        (t) =>
          t.length > 2 &&
          !["the", "for", "and", "with", "under", "show", "find", "me", "poppy"].includes(
            t
          )
      );

    const maxDuration = extractDurationLimit(rawQuery);
    const maxPrice = extractPriceLimit(rawQuery);
    const wantsFree = /\bfree\b/i.test(lowerQuery);
    const wantsMoviesOnly =
      /\bmovie|movies|film|cinema|theatre\b/i.test(lowerQuery) &&
      !/\bevent|events|concert|concerts|fest|show\b/i.test(lowerQuery);
    const wantsEventsOnly =
      /\bevent|events|concert|concerts|fest|comedy|workshop\b/i.test(lowerQuery) &&
      !/\bmovie|movies|film\b/i.test(lowerQuery);

    const rankedMovies = wantsEventsOnly
      ? []
      : movies
          .filter((m) =>
            !maxDuration ? true : Number(m.duration || 0) <= maxDuration
          )
          .map((m) => {
            const text = `${m.title} ${(m.genres || []).join(" ")} ${m.director} ${m.writer} ${(m.actors || []).join(" ")} ${m.releaseYear} ${m.description}`;
            return {
              kind: "movie",
              id: m.id,
              title: m.title,
              poster: m.poster,
              subtitle: `${(m.genres || []).slice(0, 2).join(" • ")} • ${m.duration} min`,
              meta: `${m.releaseYear} • Dir. ${m.director}`,
              score:
                scoreTokenMatches(text, tokens) +
                (tokens.length === 0 ? 1 : 0) +
                (m.releaseYear >= 2023 ? 0.25 : 0),
              route: `/movie/${m.id}`,
            };
          })
          .filter((item) => item.score > 0 || tokens.length === 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 4);

    const rankedEvents = wantsMoviesOnly
      ? []
      : events
          .filter((e) => {
            const p = Number(e.price) || 0;
            if (wantsFree && p > 0) return false;
            if (maxPrice !== null && p > maxPrice) return false;
            return true;
          })
          .map((e) => {
            const text = `${e.title} ${e.city} ${e.venue} ${e.type} ${e.organizer} ${e.description}`;
            return {
              kind: "event",
              id: e.id,
              title: e.title,
              poster: e.poster,
              subtitle: `${e.city} • ${e.venue}`,
              meta: `${e.timeframe} • ${Number(e.price) > 0 ? `₹${e.price}` : "Free Entry"}`,
              score: scoreTokenMatches(text, tokens) + (tokens.length === 0 ? 1 : 0),
              route: `/event/${e.id}`,
            };
          })
          .filter((item) => item.score > 0 || tokens.length === 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 4);

    const recommendations = [...rankedMovies, ...rankedEvents]
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    let aiResult = { text: null, modelUsed: null };
    if (recommendations.length > 0 || faqReply) {
      const llmPrompt = `You are Poppy, Ticketly's friendly ticket buddy. User asked: "${rawQuery}".
${faqReply ? `Helpful app note: ${faqReply}` : ""}
Only reference these real matches from our Supabase catalog (do NOT invent titles, prices, or venues):
${recommendations.map((r) => `- [${r.kind}] ${r.title} (${r.subtitle}, ${r.meta})`).join("\n")}
Active theatres: ${venues.map((v) => `${v.name} (${v.city})`).join(", ")}.
Write a warm 2-sentence answer highlighting the best options.`;
      aiResult = await callGeminiIfConfigured(llmPrompt);
    }

    const fallbackReply = faqReply
      ? faqReply
      : recommendations.length > 0
      ? `Here are ${recommendations.length} live pick${
          recommendations.length === 1 ? "" : "s"
        } I found for "${rawQuery}"! Tap any card below to check showtimes or grab seats.`
      : `I couldn't find an exact match for "${rawQuery}". Try asking for a genre (like "Sci-Fi" or "Horror"), a city ("Chennai", "Coimbatore"), or "free concerts"!`;

    res.json({
      reply: aiResult.text || fallbackReply,
      recommendations,
      poweredBy: aiResult.modelUsed || "poppy-index",
    });
  } catch (err) {
    console.error("Poppy AI error:", err);
    res.status(500).json({ error: "Failed to process chat request" });
  }
};

export const aiBestSeatsController = async (req, res) => {
  try {
    const { showKey, count = 2, preference = "balanced" } = req.body || {};
    const needed = Math.max(1, Math.min(8, Number(count) || 2));

    const booked = showKey ? await getBookedSeatsForShow(showKey) : [];
    const held = showKey ? getLiveHeldSeats(showKey).map((h) => h.seat) : [];
    const unavailable = new Set([...booked, ...held]);

    const preferredRows =
      preference === "recliner"
        ? [0, 1, 2]
        : preference === "budget"
        ? [12, 13, 14]
        : [5, 6, 7, 8, 4, 9, 3, 10, 11, 2, 1, 0, 12, 13, 14];

    const centerCol = (TOTAL_COLS - 1) / 2;
    let bestBlock = null;
    let bestScore = -Infinity;

    for (let rIdx = 0; rIdx < preferredRows.length; rIdx++) {
      const r = preferredRows[rIdx];
      if (r >= TOTAL_ROWS) continue;
      for (let startCol = 0; startCol <= TOTAL_COLS - needed; startCol++) {
        const blockKeys = [];
        const blockLabels = [];
        let blocked = false;
        for (let offset = 0; offset < needed; offset++) {
          const c = startCol + offset;
          const label = `${String.fromCharCode(65 + r)}${c + 1}`;
          if (unavailable.has(label)) {
            blocked = true;
            break;
          }
          blockKeys.push(`${r}-${c}`);
          blockLabels.push(label);
        }
        if (blocked) continue;

        const blockCenter = startCol + (needed - 1) / 2;
        const centerPenalty = Math.abs(blockCenter - centerCol) * 2;
        const rowBonus = (preferredRows.length - rIdx) * 3;
        const leftGap =
          startCol === 1 && !unavailable.has(`${String.fromCharCode(65 + r)}1`)
            ? -2
            : 0;
        const rightGap =
          startCol + needed === TOTAL_COLS - 1 &&
          !unavailable.has(`${String.fromCharCode(65 + r)}${TOTAL_COLS}`)
            ? -2
            : 0;

        const score = rowBonus - centerPenalty + leftGap + rightGap;
        if (score > bestScore) {
          bestScore = score;
          const cat = SEAT_CATEGORIES.find(
            (c) => r >= c.startRow && r <= c.endRow
          );
          bestBlock = {
            seatKeys: blockKeys,
            seatLabels: blockLabels,
            category: cat?.name || "Balcony",
            estimatedTotal: (cat?.price || 180) * needed,
            reason: `Best contiguous ${cat?.name || "Balcony"} seats centered in Row ${String.fromCharCode(
              65 + r
            )} with clear sightline.`,
          };
        }
      }
    }

    if (!bestBlock) {
      return res.status(404).json({
        error: `Could not find ${needed} contiguous seats together for this showtime.`,
      });
    }

    res.json(bestBlock);
  } catch (err) {
    console.error("AI best seats error:", err);
    res.status(500).json({ error: "Failed to recommend seats" });
  }
};

export const aiEventCopyController = async (req, res) => {
  try {
    const { title, type, city, venue } = req.body || {};
    if (!title?.trim()) {
      return res.status(400).json({ error: "Provide an event title first" });
    }

    const prompt = `Write a punchy, marketable 2-3 sentence event description for "${title}" (${
      type || "Live Event"
    }) happening at ${venue || "a premier venue"} in ${
      city || "your city"
    }. No hashtags or markdown.`;
    const aiResult = await callGeminiIfConfigured(prompt);

    const description =
      aiResult.text ||
      `Experience ${title} live at ${venue || "our flagship venue"} in ${
        city || "town"
      }. Join fellow fans for an unforgettable ${
        type ? type.toLowerCase() : "live"
      } showcase featuring curated performances, seamless digital QR entry, and vibrant atmosphere. Reserve your spot early before passes sell out!`;

    res.json({
      description,
      poweredBy: aiResult.modelUsed || "poppy-template",
    });
  } catch (err) {
    console.error("AI event copy error:", err);
    res.status(500).json({ error: "Failed to generate description" });
  }
};
