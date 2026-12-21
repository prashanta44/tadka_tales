import type { HoursSettings, OrderingSettings } from "@/types/domain";

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function localParts(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export interface OpenState {
  open: boolean;
  message: string;
}

/** Whether the kitchen is taking orders right now. Supports closing times past midnight. */
export function kitchenState(hours: HoursSettings, ordering: OrderingSettings, now = new Date()): OpenState {
  if (ordering.temporarily_closed) {
    return { open: false, message: ordering.closed_message || "The kitchen is closed for now. Please check back soon." };
  }
  const { day, minutes } = localParts(now, hours.timezone || "Asia/Kolkata");
  const today = hours.days.find((d) => d.day === day);
  const yesterday = hours.days.find((d) => d.day === (day + 6) % 7);

  // Yesterday's late shift spilling past midnight.
  if (yesterday && !yesterday.closed && toMinutes(yesterday.close) < toMinutes(yesterday.open) && minutes < toMinutes(yesterday.close)) {
    return { open: true, message: `Open until ${yesterday.close}` };
  }
  if (!today || today.closed) return { open: false, message: "We're closed today. Orders open again tomorrow." };

  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  const overnight = close < open;
  const isOpen = overnight ? minutes >= open : minutes >= open && minutes < close;
  if (isOpen) return { open: true, message: `Open until ${today.close}` };
  if (minutes < open) return { open: false, message: `We open at ${today.open} today.` };
  return { open: false, message: "We're closed for the night. Orders open again tomorrow." };
}
