export const mapMovieRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    poster: row.poster,
    genres: row.genres || [],
    actors: row.actors || [],
    writer: row.writer || "",
    director: row.director || "",
    duration: row.duration,
    releaseYear: row.release_year,
    description: row.description || "",
    createdBy: row.created_by || null,
    createdAt: row.created_at,
  };
};

export const mapEventRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    poster: row.poster,
    city: row.city,
    venue: row.venue,
    timeframe: row.timeframe,
    description: row.description || "",
    type: row.type,
    organizer: row.organizer,
    price: Number(row.price) || 0,
    ownerEmail: row.owner_email || null,
    createdAt: row.created_at,
  };
};

export const mapVenueRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    location: row.location,
    slots: row.slots || [],
    ownerEmail: row.owner_email || null,
    createdAt: row.created_at,
  };
};

export const mapBookingRow = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    email: row.email,
    type: row.type,
    details: row.details || {},
    showKey: row.show_key,
    ownerEmail: row.owner_email,
    bookingStatus: row.booking_status,
    price: Number(row.price) || 0,
    date: row.date,
    link_id: row.link_id,
    transactionId: row.transaction_id,
    paymentDate: row.payment_date,
    confirmationEmailSent: Boolean(row.confirmation_email_sent),
    checkedInAt: row.checked_in_at,
    checkedInBy: row.checked_in_by,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
  };
};

export const mapPaymentRow = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    bookingId: row.booking_id,
    email: row.email,
    ownerEmail: row.owner_email,
    amount: Number(row.amount) || 0,
    paymentStatus: row.payment_status,
    method: row.method,
    linkId: row.link_id,
    linkUrl: row.link_url,
    paymentDate: row.payment_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

