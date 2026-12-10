import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";

const fakeDbUrl = `data:text/javascript,${encodeURIComponent("export const sql = globalThis.__acceptanceTestSql;")}`;
const fakeMailUrl = `data:text/javascript,${encodeURIComponent("export const sendMail = (...args) => globalThis.__acceptanceTestSendMail(...args); export const emailConfigured = () => true;")}`;
const fakeAgeUrl = `data:text/javascript,${encodeURIComponent("export const WORKER_MAX_AGE = 65; export const WORKER_MIN_AGE = 18; export const ageOnDate = () => 30;")}`;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (specifier === "../db/index.js" && context.parentURL?.endsWith("/applications.js")) return { url: fakeDbUrl, shortCircuit: true };
    if (specifier === "@/app/lib/email/send-mail") return { url: fakeMailUrl, shortCircuit: true };
    if (specifier === "@/app/lib/validation/age") return { url: fakeAgeUrl, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});

globalThis.__acceptanceTestSql = createFakeSql;
globalThis.__acceptanceTestSendMail = async (message) => {
  const state = globalThis.__activeAcceptanceState;
  state.sent.push(message);
};

const { decideOwnerRequestApplication, WorkerRequestApplicationError } = await import("../src/app/lib/worker/applications.js");

function createFakeSql(strings, ...values) {
  const query = strings.join(" ? ").replace(/\s+/g, " ").trim().toLowerCase();
  const state = globalThis.__activeAcceptanceState;
  if (query.includes("select hr.id, hr.workers_needed")) {
    return Promise.resolve(state.request ? [{ ...state.request }] : []);
  }
  if (query.includes("select a.id, a.worker_id")) {
    return Promise.resolve([{ ...state.application }]);
  }
  if (query.includes("select count(*)::int as count from worker_request_applications")) {
    return Promise.resolve([{ count: state.application.status === "accepted" ? 1 : 0 }]);
  }
  if (query.includes("update worker_request_applications") && query.includes("returning id, status")) {
    if (state.raceBeforeUpdate) {
      state.application.status = "accepted";
      return Promise.resolve([]);
    }
    if (state.application.status !== "applied") return Promise.resolve([]);
    state.application.status = values[0];
    return Promise.resolve([{ id: "application-1", status: state.application.status }]);
  }
  if (query.includes("update worker_request_applications") && query.includes("returning id, worker_id")) return Promise.resolve([]);
  return Promise.resolve([]);
}

createFakeSql.begin = async (callback) => callback(createFakeSql);

function makeState({ applicationStatus = "applied", requestEnded = false, raceBeforeUpdate = false } = {}) {
  const state = {
    request: {
      id: "request-1",
      workersNeeded: 2,
      status: "open",
      role: "Cashier",
      shiftDate: "2026-12-12",
      startTime: "09:00",
      endTime: "17:00",
      shopName: "Corner Shop",
      ended: requestEnded,
    },
    application: {
      id: "application-1",
      workerId: "worker-1",
      status: applicationStatus,
      workerStatus: "approved",
      accountRole: "user",
      email: "worker@example.test",
      name: "Test Worker",
      emailVerifiedAt: new Date("2026-01-01T00:00:00Z"),
    },
    raceBeforeUpdate,
    sent: [],
  };
  globalThis.__activeAcceptanceState = state;
  return state;
}

async function expectDecisionConflict(state) {
  await assert.rejects(
    decideOwnerRequestApplication("owner-1", "request-1", "application-1", "accepted"),
    (error) => error instanceof WorkerRequestApplicationError && error.status === 409,
  );
  assert.equal(state.sent.length, 0);
}

test("a newly accepted application sends one message to that worker", async () => {
  const state = makeState();
  const result = await decideOwnerRequestApplication("owner-1", "request-1", "application-1", "accepted");
  assert.deepEqual(result, { id: "application-1", status: "accepted" });
  assert.equal(state.sent.length, 1);
  assert.equal(state.sent[0].to, "worker@example.test");
});

test("declined, repeated, withdrawn, expired, and stale decisions send no email", async () => {
  const declined = makeState();
  const declinedResult = await decideOwnerRequestApplication("owner-1", "request-1", "application-1", "declined");
  assert.equal(declinedResult.status, "declined");
  assert.equal(declined.sent.length, 0);

  const repeated = makeState();
  repeated.application.status = "accepted";
  await expectDecisionConflict(repeated);

  const withdrawn = makeState({ applicationStatus: "withdrawn" });
  await expectDecisionConflict(withdrawn);

  const expired = makeState({ requestEnded: true });
  await expectDecisionConflict(expired);

  const stale = makeState({ raceBeforeUpdate: true });
  await expectDecisionConflict(stale);
});
