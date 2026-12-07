import assert from "node:assert/strict";
import test from "node:test";
import { nextIndiaDate, relativeShiftLabel, requestTab } from "../src/app/owner/dashboard/request-lifecycle.mjs";

test("groups requests into the owner lifecycle tabs", () => {
  assert.equal(requestTab({ status: "open" }), "open");
  assert.equal(requestTab({ status: "filled" }), "filled");
  assert.equal(requestTab({ status: "closed" }), "closed-expired");
  assert.equal(requestTab({ status: "expired" }), "closed-expired");
});

test("chooses tomorrow using the India calendar date", () => {
  const now = new Date("2026-12-06T20:00:00.000Z"); // 01:30 on Dec 7 in India
  assert.equal(nextIndiaDate(now), "2026-12-08");
});

test("formats future starts and expired end times in India time", () => {
  const now = new Date("2026-12-07T06:00:00.000Z"); // 11:30 IST
  assert.equal(relativeShiftLabel({ status: "open", shiftDate: "2026-12-07", startTime: "14:30", endTime: "16:00" }, now), "Starts in 3 hours");
  assert.equal(relativeShiftLabel({ status: "expired", shiftDate: "2026-12-07", startTime: "09:00", endTime: "10:00" }, now), "Started 2 hours ago");
});

test("returns an empty label for invalid stored date or time", () => {
  assert.equal(relativeShiftLabel({ status: "open", shiftDate: "invalid", startTime: "bad", endTime: "bad" }), "");
});
