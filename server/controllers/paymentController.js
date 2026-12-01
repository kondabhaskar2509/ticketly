import axios from "axios";
import { getSupabase } from "../db/supabase.js";
import { getAdminEmail } from "../middleware.js";
import { mapBookingRow, mapPaymentRow } from "../utils/mappers.js";
import { markSeatsAsBooked } from "./seatController.js";
import {
  buildBookingConfirmationEmail,
  dispatchEmail,
} from "./emailController.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isUuid = (val) => typeof val === "string" && UUID_REGEX.test(val);

const CASHFREE_HEADERS = () => ({
  "x-api-version": "2025-01-01",
  "x-client-id": process.env.CASHFREE_CLIENT_ID,
  "x-client-secret": process.env.CASHFREE_CLIENT_SECRET,
  "Content-Type": "application/json",
});

const isAdminUser = (user) =>
  user?.role === "admin" || user?.email?.toLowerCase() === getAdminEmail();

const mapCashfreeStatus = (cashfreeStatus) => {
  if (cashfreeStatus === "PAID") return "PAID";
  if (cashfreeStatus === "EXPIRED" || cashfreeStatus === "CANCELLED") {
    return "FAILED";
  }
  return "PENDING";
};

const finalizePaymentAndBooking = async ({ booking, payment, newStatus }) => {
  const supabase = getSupabase();
  const now = new Date().toISOString();

  await supabase
    .from("payments")
    .update({
      payment_status: newStatus,
      ...(newStatus === "PAID" ? { payment_date: now } : {}),
      updated_at: now,
    })
    .eq("id", payment.id);

  await supabase
    .from("bookings")
    .update({
      booking_status: newStatus,
      ...(newStatus === "PAID"
        ? { payment_date: now, transaction_id: payment.link_id }
        : {}),
    })
    .eq("id", booking.id);

  if (newStatus === "PAID") {
    if (
      booking.type === "movie" &&
      booking.show_key &&
      Array.isArray(booking.details?.selectedSeats)
    ) {
      await markSeatsAsBooked(booking.show_key, booking.details.selectedSeats);
    }

    if (!booking.confirmation_email_sent) {
      const mappedBooking = {
        ...mapBookingRow(booking),
        bookingStatus: "PAID",
      };
      const mappedPayment = {
        ...mapPaymentRow(payment),
        paymentStatus: "PAID",
      };
      const template = buildBookingConfirmationEmail(
        mappedBooking,
        mappedPayment
      );
      dispatchEmail({ to: booking.email, ...template })
        .then((sent) => {
          if (sent) {
            return supabase
              .from("bookings")
              .update({ confirmation_email_sent: true })
              .eq("id", booking.id);
          }
        })
        .catch((mailErr) => {
          console.error("Failed to send booking confirmation email:", mailErr);
        });
    }
  }
};

export const createPaymentLinkController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const userEmail = req.user?.email?.toLowerCase();
    const userName = req.user?.name || "Customer";
    const bookingId = req.body?.bookingId || req.query?.bookingId;

    if (!bookingId || !isUuid(bookingId)) {
      return res.status(400).json({ error: "Valid bookingId is required" });
    }

    const { data: booking, error: bErr } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();

    if (bErr || !booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    if (booking.email?.toLowerCase() !== userEmail && !isAdminUser(req.user)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (booking.booking_status === "PAID") {
      return res.status(400).json({ error: "Booking is already paid" });
    }

    const totalAmount = Number(booking.price);
    if (!totalAmount || totalAmount <= 0) {
      return res
        .status(400)
        .json({ error: "Booking amount must be greater than zero" });
    }

    const { data: existingPayment } = await supabase
      .from("payments")
      .select("*")
      .eq("booking_id", booking.id)
      .eq("payment_status", "PENDING")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPayment?.link_url && existingPayment?.link_id) {
      return res.json({
        link_url: existingPayment.link_url,
        link_id: existingPayment.link_id,
      });
    }

    const linkId = `link_${booking.id.replace(/-/g, "").slice(0, 12)}_${Date.now()}`;

    const cashfreeRequest = {
      customer_details: {
        customer_email: booking.email,
        customer_name: userName,
        customer_phone: "9999999999",
      },
      link_amount: totalAmount,
      link_currency: "INR",
      link_purpose: `Ticketly - ${booking.details?.title || booking.type}`,
      link_id: linkId,
      link_meta: {
        notify_url: `${process.env.BACKEND}/cashfree-webhook`,
        return_url: `${process.env.FRONTEND}/payment-status?bookingId=${booking.id}`,
        upi_intent: false,
      },
      payment_methods: ["upi"],
      link_expiry_time: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      link_notify: { send_email: false, send_sms: false },
      link_partial_payments: false,
      link_auto_reminders: false,
      link_notes: { bookingId: booking.id },
    };

    const response = await axios.post(
      "https://sandbox.cashfree.com/pg/links",
      cashfreeRequest,
      { headers: CASHFREE_HEADERS() }
    );

    if (!response.data?.link_url || !response.data?.link_id) {
      return res.status(502).json({
        error: "Payment link creation failed: No link returned from Cashfree",
      });
    }

    await supabase.from("payments").insert({
      booking_id: booking.id,
      email: booking.email,
      owner_email: booking.owner_email || null,
      amount: totalAmount,
      payment_status: "PENDING",
      method: "UPI",
      link_id: response.data.link_id,
      link_url: response.data.link_url,
    });

    await supabase
      .from("bookings")
      .update({ link_id: response.data.link_id })
      .eq("id", booking.id);

    res.json({
      link_url: response.data.link_url,
      link_id: response.data.link_id,
    });
  } catch (error) {
    console.error(
      "Payment link creation error:",
      error.response?.data || error.message
    );
    res.status(500).json({
      error: error.response?.data?.message || "Payment link creation failed",
    });
  }
};

export const getPaymentByBookingController = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!isUuid(bookingId)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const supabase = getSupabase();
    const { data: payment, error } = await supabase
      .from("payments")
      .select("*")
      .eq("booking_id", bookingId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !payment) {
      return res.status(404).json({ error: "Payment not found" });
    }

    if (
      !isAdminUser(req.user) &&
      payment.email?.toLowerCase() !== req.user?.email?.toLowerCase()
    ) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const { data: bookingRow } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();

    res.json({
      ...mapPaymentRow(payment),
      bookingDetails: mapBookingRow(bookingRow),
    });
  } catch (error) {
    console.error("Error fetching payment:", error);
    res.status(500).json({ error: "Failed to fetch payment" });
  }
};

export const getUserPaymentsController = async (req, res) => {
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
      .from("payments")
      .select("*")
      .eq("email", email.toLowerCase())
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json((data || []).map(mapPaymentRow));
  } catch (error) {
    console.error("Error fetching user payments:", error);
    res.status(500).json({ error: "Failed to fetch user payments" });
  }
};

export const getOwnerPaymentsController = async (req, res) => {
  try {
    const supabase = getSupabase();
    let query = supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false });

    if (!isAdminUser(req.user)) {
      query = query.eq("owner_email", req.user?.email?.toLowerCase());
    }

    const { data, error } = await query;
    if (error) throw error;
    res.json((data || []).map(mapPaymentRow));
  } catch (error) {
    console.error("Error fetching owner payments:", error);
    res.status(500).json({ error: "Failed to fetch partner payments" });
  }
};

export const getAllPaymentsController = async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json((data || []).map(mapPaymentRow));
  } catch (error) {
    console.error("Error fetching all payments:", error);
    res.status(500).json({ error: "Failed to fetch all payments" });
  }
};

export const updatePaymentStatusController = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!isUuid(bookingId)) {
      return res.status(400).json({ error: "Invalid booking ID" });
    }

    const supabase = getSupabase();
    const { data: booking } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    if (
      !isAdminUser(req.user) &&
      booking.email?.toLowerCase() !== req.user?.email?.toLowerCase()
    ) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("booking_id", booking.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!payment || !payment.link_id) {
      return res.status(404).json({ error: "Payment or linkId not found" });
    }

    if (payment.payment_status === "PAID") {
      return res.json({ status: "PAID" });
    }

    const statusResponse = await axios.get(
      `https://sandbox.cashfree.com/pg/links/${payment.link_id}`,
      { headers: CASHFREE_HEADERS() }
    );

    const cashfreeLinkStatus = statusResponse.data?.link_status;
    let newStatus = mapCashfreeStatus(cashfreeLinkStatus);
    let lastAttemptStatus = null;

    if (newStatus === "PENDING") {
      try {
        const ordersRes = await axios.get(
          `https://sandbox.cashfree.com/pg/links/${payment.link_id}/orders`,
          { headers: CASHFREE_HEADERS() }
        );
        const orders = Array.isArray(ordersRes.data) ? ordersRes.data : [];
        if (orders.some((o) => o.order_status === "PAID")) {
          newStatus = "PAID";
        } else if (orders.length > 0) {
          lastAttemptStatus = orders[0].order_status || null;
        }
      } catch {
        // Ignore sub-order query error; keep link status
      }
    }

    await finalizePaymentAndBooking({ booking, payment, newStatus });
    res.json({ status: newStatus, lastAttemptStatus });
  } catch (error) {
    console.error("Error updating payment status:", error);
    res.status(500).json({ error: "Failed to update payment status" });
  }
};

export const cashfreeWebhookController = async (req, res) => {
  try {
    const linkId = req.body?.data?.order?.order_tags?.link_id || req.body?.link_id;
    if (!linkId) {
      return res.status(200).json({ received: true });
    }

    const supabase = getSupabase();
    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("link_id", linkId)
      .maybeSingle();

    if (!payment) {
      return res.status(200).json({ received: true });
    }

    const { data: booking } = await supabase
      .from("bookings")
      .select("*")
      .eq("id", payment.booking_id)
      .maybeSingle();

    if (!booking) {
      return res.status(200).json({ received: true });
    }

    const statusResponse = await axios.get(
      `https://sandbox.cashfree.com/pg/links/${linkId}`,
      { headers: CASHFREE_HEADERS() }
    );
    const newStatus = mapCashfreeStatus(statusResponse.data?.link_status);

    await finalizePaymentAndBooking({ booking, payment, newStatus });
    res.status(200).json({ received: true, status: newStatus });
  } catch (error) {
    console.error("Cashfree webhook error:", error);
    res.status(200).json({ received: true });
  }
};
