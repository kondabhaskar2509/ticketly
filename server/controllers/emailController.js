import nodemailer from "nodemailer";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const createTransporter = () =>
  nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

export const buildBookingConfirmationEmail = (booking, payment) => {
  const bookingId = escapeHtml(booking?._id?.toString() || booking?.id || booking?.bookingId || "");
  const bookingType = escapeHtml(booking?.type || "");
  const status = escapeHtml(booking?.bookingStatus || booking?.status || "PAID");
  const price = escapeHtml(booking?.price ?? 0);

  const detailItems = booking?.details
    ? Object.entries(booking.details)
        .map(([key, value]) => {
          const formatted = Array.isArray(value) ? value.join(", ") : value;
          return `<li><strong style="color:#a7f3d0;">${escapeHtml(
            key
          )}:</strong> ${escapeHtml(formatted)}</li>`;
        })
        .join("")
    : "";

  const paymentHtml = payment
    ? `<h3 style="color:#10b981; margin-top:20px;">Payment Details</h3>
       <ul style="line-height:1.8; padding-left:18px;">
         <li><strong style="color:#a7f3d0;">Transaction ID:</strong> ${escapeHtml(
           payment.linkId
         )}</li>
         <li><strong style="color:#a7f3d0;">Amount Paid:</strong> ₹${escapeHtml(
           payment.amount
         )}</li>
         <li><strong style="color:#a7f3d0;">Method:</strong> ${escapeHtml(
           payment.method || "UPI"
         )}</li>
       </ul>`
    : "";

  return {
    subject: "Your Ticket Booking Confirmation - Ticketly",
    html: `<html>
      <body style="font-family: 'Segoe UI', Arial, sans-serif; background:#050807; color:#e2e8f0; padding:24px;">
        <div style="max-width:600px; margin:0 auto; background:#0b120f; border:1px solid #14532d; border-radius:14px; padding:28px;">
          <h2 style="color:#10b981; margin-top:0;">Booking Confirmed!</h2>
          <p>Thank you for booking with Ticketly. Present your Booking ID or QR pass at the venue.</p>
          <h3 style="color:#10b981;">Ticket Summary</h3>
          <ul style="line-height:1.8; padding-left:18px;">
            <li><strong style="color:#a7f3d0;">Booking ID:</strong> ${bookingId}</li>
            <li><strong style="color:#a7f3d0;">Category:</strong> ${bookingType}</li>
            ${detailItems}
            <li><strong style="color:#a7f3d0;">Status:</strong> ${status}</li>
            <li><strong style="color:#a7f3d0;">Total:</strong> ₹${price}</li>
          </ul>
          ${paymentHtml}
          <hr style="border:none; border-top:1px solid #14532d; margin:24px 0;">
          <p style="font-size:12px; color:#94a3b8;">Ticketly • Movies &amp; Live Experiences</p>
        </div>
      </body>
    </html>`,
  };
};

export const dispatchEmail = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("Email credentials missing; skipping email dispatch.");
    return false;
  }
  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    html,
  });
  return true;
};

export const sendMailController = async (req, res) => {
  try {
    const userEmail = req.user?.email;
    const { booking, payment } = req.body || {};

    if (!userEmail || !booking) {
      return res.status(400).json({
        status: "error",
        message: "Authenticated user and booking details are required",
      });
    }

    const template = buildBookingConfirmationEmail(booking, payment);
    await dispatchEmail({ to: userEmail, ...template });

    res.json({ status: "success" });
  } catch (error) {
    console.error("Error sending mail:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to send email",
    });
  }
};
