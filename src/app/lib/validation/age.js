// Pure date helpers (no imports) so the browser form, the API and the tests use exactly the same age rule.
// "Today" is the calendar date in India (Asia/Kolkata), the same zone the database uses for shift times.

export const WORKER_MIN_AGE = 18;
export const WORKER_MAX_AGE = 90;

const indiaDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });

/** "YYYY-MM-DD" -> { y, m, d } for a real calendar date, otherwise null (rejects 2026-02-30 and bad formats). */
export function parseDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return { y, m, d };
}

/** Today's date in India as "YYYY-MM-DD". `now` is injectable for tests. */
export function todayInIndia(now = new Date()) {
  return indiaDate.format(now);
}

/** Whole years between the date of birth and today in India. Null for an invalid date or a date in the future. */
export function ageOnDate(value, now = new Date()) {
  const dob = parseDateOnly(value);
  const today = parseDateOnly(todayInIndia(now));
  if (!dob || !today) return null;
  let age = today.y - dob.y;
  if (today.m < dob.m || (today.m === dob.m && today.d < dob.d)) age -= 1;
  return age < 0 ? null : age;
}
