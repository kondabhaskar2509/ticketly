export const SEAT_CATEGORIES = [
  { name: "Recliner", startRow: 0, endRow: 2, price: 250 },
  { name: "Balcony", startRow: 3, endRow: 11, price: 180 },
  { name: "Lower Class", startRow: 12, endRow: 14, price: 130 },
];

export const TOTAL_ROWS = 15;
export const TOTAL_COLS = 12;

export const getSeatCategoryByRow = (rowIndex) =>
  SEAT_CATEGORIES.find(
    (cat) => rowIndex >= cat.startRow && rowIndex <= cat.endRow
  ) || null;

export const parseAlphaSeat = (seatLabel) => {
  if (typeof seatLabel !== "string") return null;
  const match = /^([A-O])(\d{1,2})$/.exec(seatLabel.trim().toUpperCase());
  if (!match) return null;
  const rowIndex = match[1].charCodeAt(0) - 65;
  const colNumber = Number(match[2]);
  if (
    rowIndex < 0 ||
    rowIndex >= TOTAL_ROWS ||
    colNumber < 1 ||
    colNumber > TOTAL_COLS
  ) {
    return null;
  }
  return { rowIndex, colIndex: colNumber - 1, label: `${match[1]}${colNumber}` };
};

export const computeMovieSeatsPrice = (alphaSeats) => {
  if (!Array.isArray(alphaSeats) || alphaSeats.length === 0) {
    throw new Error("At least one seat must be selected");
  }
  const uniqueSeats = new Set();
  let total = 0;

  for (const rawSeat of alphaSeats) {
    const parsed = parseAlphaSeat(rawSeat);
    if (!parsed) {
      throw new Error(`Invalid seat selection: ${rawSeat}`);
    }
    if (uniqueSeats.has(parsed.label)) {
      throw new Error(`Duplicate seat selection: ${parsed.label}`);
    }
    uniqueSeats.add(parsed.label);
    const category = getSeatCategoryByRow(parsed.rowIndex);
    if (!category) {
      throw new Error(`Unsupported seat row: ${parsed.label}`);
    }
    total += category.price;
  }

  return {
    totalPrice: total,
    normalizedSeats: Array.from(uniqueSeats),
  };
};

export const buildShowKey = ({ movieId, title, theatre, date, slot }) => {
  const clean = (val) =>
    String(val || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
  return `${clean(movieId || title)}__${clean(theatre)}__${clean(date)}__${clean(
    slot
  )}`;
};

