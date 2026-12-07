export function nextIndiaDate(now = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
  const [year, month, day] = today.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

export function relativeShiftLabel(request, now = new Date()) {
  const isExpired = request.status === "expired";
  const date = String(request.shiftDate).slice(0, 10);
  const time = String(isExpired ? request.endTime : request.startTime).slice(0, 8);
  const target = new Date(`${date}T${time}+05:30`);
  if (Number.isNaN(target.getTime())) return "";

  const delta = target.getTime() - now.getTime();
  const absMinutes = Math.round(Math.abs(delta) / 60_000);
  const [value, unit] = absMinutes >= 1440
    ? [Math.round(absMinutes / 1440), "day"]
    : absMinutes >= 60
      ? [Math.round(absMinutes / 60), "hour"]
      : [absMinutes, "minute"];
  const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return isExpired ? `Started ${relative.format(-value, unit)}` : `Starts ${relative.format(value, unit)}`;
}

export function requestTab(request) {
  if (request.status === "open") return "open";
  if (request.status === "filled") return "filled";
  return "closed-expired";
}
