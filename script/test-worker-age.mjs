import test from "node:test";
import assert from "node:assert/strict";
import { ageOnDate, parseDateOnly, WORKER_MAX_AGE, WORKER_MIN_AGE } from "../src/app/lib/validation/age.js";

// 2026-12-02 12:00 UTC is 17:30 on 2026-12-02 in India.
const now = new Date(Date.UTC(2026, 11, 2, 12, 0, 0));

test("turns 18 today counts as 18, tomorrow does not", () => {
  assert.equal(ageOnDate("2008-12-02", now), 18);
  assert.equal(ageOnDate("2008-12-03", now), 17);
  assert.ok(ageOnDate("2008-12-02", now) >= WORKER_MIN_AGE);
  assert.ok(ageOnDate("2008-12-03", now) < WORKER_MIN_AGE);
});

test("90 is the maximum allowed age", () => {
  assert.equal(ageOnDate("1936-12-02", now), WORKER_MAX_AGE);
  assert.equal(ageOnDate("1935-12-02", now), WORKER_MAX_AGE + 1);
});

test("uses the India calendar date, not UTC", () => {
  // 2026-12-02 20:00 UTC is already 2026-12-03 01:30 in India, so a 2008-12-03 birthday is 18 there.
  const lateUtc = new Date(Date.UTC(2026, 11, 2, 20, 0, 0));
  assert.equal(ageOnDate("2008-12-03", lateUtc), 18);
  assert.equal(ageOnDate("2008-12-03", now), 17);
});

test("leap-day birthdays", () => {
  assert.equal(ageOnDate("2000-02-29", now), 26);
  assert.equal(parseDateOnly("2001-02-29"), null);
});

test("invalid and future dates give null", () => {
  for (const bad of ["abc", "2026-02-30", "2026-13-01", "", null, undefined, "2030-01-01", "12/03/2001"]) {
    assert.equal(ageOnDate(bad, now), null, String(bad));
  }
});
