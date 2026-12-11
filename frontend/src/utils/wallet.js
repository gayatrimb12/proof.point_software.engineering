// Money helpers for the in-app wallet. Amounts are integer cents everywhere;
// floats are only ever a display concern.

export function formatCents(cents) {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(Math.trunc(cents));
  const dollars = Math.floor(absolute / 100);
  const remainder = String(absolute % 100).padStart(2, "0");
  return `${sign}$${dollars.toLocaleString("en-US")}.${remainder}`;
}

export function parseDollarsToCents(input) {
  if (typeof input !== "string") {
    return null;
  }

  const text = input.trim().replace(/^\$/, "");
  // Whole dollars with an optional 1-2 digit cents part. Rejects negatives,
  // more than two decimal places, and anything non-numeric.
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const [dollars, cents = ""] = text.split(".");
  const total = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
  return Number.isSafeInteger(total) ? total : null;
}
