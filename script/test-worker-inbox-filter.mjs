import test from "node:test";
import assert from "node:assert/strict";
import { matchesWorkerInboxFilter } from "../src/app/worker/inbox/worker-inbox-filter.mjs";

test("application filter keeps owner decisions visible with submitted applications", () => {
  for (const status of ["applied", "accepted", "declined"]) {
    assert.equal(matchesWorkerInboxFilter(status, "applied"), true, `${status} should be in Applied`);
  }
  assert.equal(matchesWorkerInboxFilter(null, "applied"), false);
  assert.equal(matchesWorkerInboxFilter("withdrawn", "applied"), false);
});

test("available filter includes only requests without an active application", () => {
  assert.equal(matchesWorkerInboxFilter(null, "available"), true);
  assert.equal(matchesWorkerInboxFilter("withdrawn", "available"), true);
  for (const status of ["applied", "accepted", "declined"]) {
    assert.equal(matchesWorkerInboxFilter(status, "available"), false);
  }
});
