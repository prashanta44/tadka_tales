import type { OrderStatus, PaymentStatus } from "@/types/domain";

export const STATUS_TONE: Record<OrderStatus, "neutral" | "green" | "amber" | "red" | "blue"> = {
  placed: "amber",
  confirmed: "blue",
  preparing: "blue",
  ready: "blue",
  out_for_delivery: "blue",
  delivered: "green",
  collected: "green",
  cancelled: "red",
};

export const PAYMENT_TONE: Record<PaymentStatus, "neutral" | "green" | "amber" | "red" | "blue"> = {
  pending: "amber",
  paid: "green",
  failed: "red",
  refunded: "neutral",
};

const IST = "Asia/Kolkata";
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: IST, dateStyle: "medium", timeStyle: "short" });
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit" });
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, dateStyle: "medium" });

export function minutesAgo(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`;
}

/** Start of the given IST day (YYYY-MM-DD) as an ISO timestamp. */
export function istDayStart(day: string) {
  return new Date(`${day}T00:00:00+05:30`).toISOString();
}

export function todayIst(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(now); // YYYY-MM-DD
}

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00+05:30`);
  d.setUTCDate(d.getUTCDate() + n);
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(d);
}

/** RFC 4180 CSV, with formula-injection protection for spreadsheet apps. */
export function toCsv(rows: (string | number | null | undefined)[][]) {
  return rows
    .map((r) =>
      r
        .map((v) => {
          let s = v == null ? "" : String(v);
          if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
          return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\r\n");
}
