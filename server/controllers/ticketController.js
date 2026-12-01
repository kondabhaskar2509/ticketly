import { getSupabase } from "../db/supabase.js";
import { getAdminEmail } from "../middleware.js";
import { buildShowKey, computeMovieSeatsPrice } from "../utils/pricing.js";
import { mapBookingRow } from "../utils/mappers.js";
import { getBookedSeatsForShow, getLiveHeldSeats } from "./seatController.js";
import {
  buildBookingConfirmationEmail,
  dispatchEmail,
} from "./emailController.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isUuid = (val) => typeof val === "string" && UUID_REGEX.test(val);

const isAdminUser = (user) =>
  user?.role === "admin" || user?.email?.toLowerCase() === getAdminEmail();

export const createBookingController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const userEmail = req.user?.email?.toLowerCase();
    const { type, details = {}, date } = req.body || {};

    if (!userEmail || !["movie", "event"].includes(type)) {
      return res.status(400).json({
        error: "Valid booking type ('movie' or 'event') is required",
      });
    }

    let computedPrice = 0;
    let sanitizedDetails = {};
    let showKey = null;
    let ownerEmail = null;

    if (type === "movie") {
      const {
        movieId,
        title,
        theatre,
        slot,
        selectedDate,
        selectedSeats,
        duration,
      } = details;

      if (!title || !theatre || !slot || !selectedDate) {
        return res.status(400).json({
          error: "Movie title, theatre, date, and slot are required",
        });
      }

      const { totalPrice, normalizedSeats } =
        computeMovieSeatsPrice(selectedSeats);

      showKey = buildShowKey({
        movieId,
        title,
        theatre,
        date: selectedDate,
        slot,
      });

      const bookedSeats = await getBookedSeatsForShow(showKey);
      const conflictBooked = normalizedSeats.filter((s) =>
        bookedSeats.includes(s)
      );
      if (conflictBooked.length > 0) {
        return res.status(409).json({
          error: `Seat(s) ${conflictBooked.join(", ")} are already booked.`,
        });
      }

      const heldSeats = getLiveHeldSeats(showKey);
      const conflictHeld = normalizedSeats.filter((s) =>
        heldSeats.some(
          (h) =>
            h.seat === s &&
            h.holderEmail &&
            h.holderEmail.toLowerCase() !== userEmail
        )
      );
      if (conflictHeld.length > 0) {
        return res.status(409).json({
          error: `Seat(s) ${conflictHeld.join(
            ", "
          )} are currently held by another customer.`,
        });
      }

      const { data: venueDoc } = await supabase
        .from("venues")
        .select("owner_email")
        .eq("name", theatre)
        .maybeSingle();

      if (venueDoc?.owner_email) {
        ownerEmail = venueDoc.owner_email;
      }

      computedPrice = totalPrice;
      sanitizedDetails = {
        movieId: movieId || null,
        title,
        theatre,
        slot,
        selectedDate,
        selectedSeats: normalizedSeats,
        duration: duration || null,
      };
    } else if (type === "event") {
      const eventIdNum = Number(details.eventId);
      const quantity = Math.max(1, Math.min(10, Number(details.quantity) || 1));

      let eventDoc = null;
      if (!Number.isNaN(eventIdNum)) {
        const { data } = await supabase
          .from("events")
          .select("*")
          .eq("id", eventIdNum)
          .maybeSingle();
        eventDoc = data;
      }
      if (!eventDoc && details.title) {
        const { data } = await supabase
          .from("events")
          .select("*")
          .eq("title", details.title)
          .maybeSingle();
        eventDoc = data;
      }

      if (!eventDoc) {
        return res.status(404).json({ error: "Event not found" });
      }

      const unitPrice = Math.max(0, Number(eventDoc.price) || 0);
      computedPrice = unitPrice * quantity;
      ownerEmail = eventDoc.owner_email || null;

      sanitizedDetails = {
        eventId: eventDoc.id,
        title: eventDoc.title,
        city: eventDoc.city,
        venue: eventDoc.venue,
        timeframe: eventDoc.timeframe,
        organizer: eventDoc.organizer,
        quantity,
        unitPrice,
      };
    }

    const { data: created, error } = await supabase
      .from("bookings")
      .insert({
        email: userEmail,
        type,
        details: sanitizedDetails,
        show_key: showKey,
        owner_email: ownerEmail,
        booking_status: "PENDING",
        price: computedPrice,
        date: date || new Date().toISOString(),
        link_id: null,
        confirmation_email_sent: false,
      })
      .select("*")
      .single();

    if (error) throw error;
    const mapped = mapBookingRow(created);

    res.status(201).json({
      bookingStatus: mapped.bookingStatus,
      bookingId: mapped.id,
      booking: mapped,
    });
  } catch (error) {
    console.error("Error creating booking:", error);
    res.status(400).json({ error: error.message || "Failed to create booking" });
  }
};

export const getBookingController = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const supabase = getSupabase();
    const { data: row, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !row) {
      return res.status(404).json({ error: "Booking not found" });
    }

    const requesterEmail = req.user?.email?.toLowerCase();
    const canView =
      isAdminUser(req.user) ||
      row.email?.toLowerCase() === requesterEmail ||
      (row.owner_email && row.owner_email.toLowerCase() === requesterEmail);

    if (!canView) {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.json(mapBookingRow(row));
  } catch (error) {
    console.error("Error fetching booking:", error);
    res.status(500).json({ error: "Failed to fetch booking" });
  }
};

export const getUserBookingsController = async (req, res) => {
  try {
    const { email } = req.params;
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    if (
      !isAdminUser(req.user) &&
      email.toLowerCase() !== req.user?.email?.toLowerCase()
    ) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("email", email.toLowerCase())
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json((data || []).map(mapBookingRow));
  } catch (error) {
    console.error("Error fetching user bookings:", error);
    res.status(500).json({ error: "Failed to fetch user bookings" });
  }
};

export const getOwnerBookingsController = async (req, res) => {
  try {
    const supabase = getSupabase();
    let query = supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (!isAdminUser(req.user)) {
      query = query.eq("owner_email", req.user?.email?.toLowerCase());
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json((data || []).map(mapBookingRow));
  } catch (error) {
    console.error("Error fetching owner bookings:", error);
    res.status(500).json({ error: "Failed to fetch partner bookings" });
  }
};

export const getAllBookingsController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json((data || []).map(mapBookingRow));
  } catch (error) {
    console.error("Error fetching all bookings:", error);
    res.status(500).json({ error: "Failed to fetch all bookings" });
  }
};

export const updateEventBookingController = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const supabase = getSupabase();
    const { data: booking, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    if (
      booking.email?.toLowerCase() !== req.user?.email?.toLowerCase() &&
      !isAdminUser(req.user)
    ) {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (booking.type !== "event" || Number(booking.price) > 0) {
      return res.status(400).json({
        error: "Paid bookings can only be confirmed via payment verification.",
      });
    }

    const { data: updated, error: updErr } = await supabase
      .from("bookings")
      .update({
        booking_status: "PAID",
        payment_date: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updErr) throw updErr;

    if (!booking.confirmation_email_sent) {
      try {
        const mapped = mapBookingRow(updated);
        const template = buildBookingConfirmationEmail(mapped, null);
        await dispatchEmail({ to: booking.email, ...template });
        await supabase
          .from("bookings")
          .update({ confirmation_email_sent: true })
          .eq("id", id);
      } catch (mailErr) {
        console.error("Confirmation email failed:", mailErr);
      }
    }

    res.json({ status: "success" });
  } catch (error) {
    console.error("Error updating booking:", error);
    res.status(500).json({ error: "Failed to update booking" });
  }
};

export const cancelBookingController = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const supabase = getSupabase();
    const { data: booking, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    if (
      booking.email?.toLowerCase() !== req.user?.email?.toLowerCase() &&
      !isAdminUser(req.user)
    ) {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (booking.booking_status === "PAID") {
      return res.status(400).json({
        error: "Confirmed paid tickets cannot be self-cancelled online.",
      });
    }

    const { error: updErr } = await supabase
      .from("bookings")
      .update({
        booking_status: "FAILED",
        cancelled_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updErr) throw updErr;
    res.json({ status: "success" });
  } catch (error) {
    console.error("Cancel booking error:", error);
    res.status(500).json({ error: "Failed to cancel booking" });
  }
};

export const checkinBookingController = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const supabase = getSupabase();
    const { data: booking, error } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !booking) {
      return res.status(404).json({ error: "Ticket not found" });
    }

    const requesterEmail = req.user?.email?.toLowerCase();
    if (
      !isAdminUser(req.user) &&
      booking.owner_email?.toLowerCase() !== requesterEmail
    ) {
      return res.status(403).json({
        error: "This ticket does not belong to your venue or event.",
      });
    }

    if (booking.booking_status !== "PAID") {
      return res.status(400).json({
        error: `Ticket is not valid for entry (status: ${booking.booking_status})`,
      });
    }

    if (booking.checked_in_at) {
      return res.status(409).json({
        error: `Ticket already checked in at ${new Date(
          booking.checked_in_at
        ).toLocaleString()}`,
        booking: mapBookingRow(booking),
      });
    }

    const now = new Date().toISOString();
    const { data: updated, error: updErr } = await supabase
      .from("bookings")
      .update({ checked_in_at: now, checked_in_by: requesterEmail })
      .eq("id", id)
      .select("*")
      .single();

    if (updErr) throw updErr;

    res.json({
      status: "success",
      checkedInAt: now,
      booking: mapBookingRow(updated),
    });
  } catch (error) {
    console.error("Check-in error:", error);
    res.status(500).json({ error: "Failed to verify ticket check-in" });
  }
};
