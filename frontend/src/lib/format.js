export const rupees = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

// "2026-11-12" -> local Date at noon (avoids timezone day-shift)
export const parseDay = (s) => new Date(`${s}T12:00:00`);

export const longDate = (s) =>
  parseDay(s).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
export const shortDate = (s) =>
  parseDay(s).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

export const time12 = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

export const initials = (name = "") =>
  name
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Compact summary of working days, e.g. "Mon–Fri, Sat".
export const workingDays = (availability = []) => {
  const days = [...new Set(availability.map((a) => a.day))].sort();
  if (!days.length) return "No schedule set";
  const runs = [];
  for (const d of days) {
    const last = runs.at(-1);
    if (last && d === last[1] + 1) last[1] = d;
    else runs.push([d, d]);
  }
  return runs
    .map(([a, b]) =>
      a === b
        ? DAYS[a]
        : b === a + 1
          ? `${DAYS[a]}, ${DAYS[b]}`
          : `${DAYS[a]}–${DAYS[b]}`,
    )
    .join(", ");
};

// Local (browser) date string for today + n days, in the clinic's timezone (IST).
export const clinicToday = () =>
  new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const addDays = (s, n) =>
  new Date(new Date(`${s}T00:00:00Z`).getTime() + n * 86400000)
    .toISOString()
    .slice(0, 10);

export const STATUS_STYLE = {
  pending: "bg-warn-bg text-warn-ink",
  confirmed: "bg-mint text-brand-deep",
  completed: "bg-line text-ink-soft",
  cancelled: "bg-danger-bg text-danger-ink",
  expired: "bg-line text-ink-soft",
};
export const STATUS_LABEL = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
};
