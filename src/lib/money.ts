const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** Formats integer paise as rupees, e.g. 34900 -> "₹349". */
export function formatPaise(paise: number): string {
  return inr.format(paise / 100);
}

/** Parses a rupee string/number from a form into integer paise. Returns NaN when invalid. */
export function rupeesToPaise(value: string | number): number {
  const n = typeof value === "number" ? value : Number(String(value).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(n)) return Number.NaN;
  return Math.round(n * 100);
}
