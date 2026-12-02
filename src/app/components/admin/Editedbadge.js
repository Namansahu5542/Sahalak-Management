const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

/**
 * Tells the admin that an owner changed something after the last review.
 * Shows nothing when the latest edit is older than the last review (the admin has already seen it).
 */
export default function EditedBadge({ edit, reviewedAt, status }) {
  if (!edit || edit.changed.length === 0) return null;
  if (reviewedAt && new Date(edit.at) <= new Date(reviewedAt)) return null;

  const heading = status === "verified" ? "Edited since approval" : "Last edit";
  const renamed = edit.changed.includes("name") && edit.nameFrom && edit.nameTo;

  return (
    <p className="mb-0 mt-3 rounded-xl border border-[#B99D73]/40 bg-[#B99D73]/10 p-3 text-xs text-[#B99D73]">
      <span className="font-semibold">{heading}:</span> {edit.changed.join(", ")} · {dateFormat.format(new Date(edit.at))}
      {renamed ? <span className="mt-1 block text-[#F5F3EF]/70">{`Name: ${edit.nameFrom} → ${edit.nameTo}`}</span> : null}
    </p>
  );
}
