export function matchesWorkerInboxFilter(applicationStatus, filter) {
  if (filter === "available") {
    return !applicationStatus || applicationStatus === "withdrawn";
  }
  if (filter === "applied") {
    return ["applied", "accepted", "declined"].includes(applicationStatus);
  }
  return true;
}
