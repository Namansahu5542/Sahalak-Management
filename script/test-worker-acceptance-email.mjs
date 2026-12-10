import assert from "node:assert/strict";
import test from "node:test";
import { buildWorkerAcceptanceEmail, deliverWorkerAcceptanceEmail } from "../src/app/lib/worker/acceptance-email.mjs";

test("builds an acceptance email addressed to the accepted worker", () => {
  const message = buildWorkerAcceptanceEmail({
    workerName: "Asha",
    workerEmail: "asha@example.test",
    shopName: "Corner Shop",
    role: "Cashier",
    shiftDate: "2026-12-12",
    startTime: "09:00:00",
    endTime: "17:00:00",
    appBaseUrl: "https://sahalak.example",
  });

  assert.equal(message.to, "asha@example.test");
  assert.match(message.subject, /accepted/i);
  assert.match(message.text, /Cashier at Corner Shop on 2026-12-12, 09:00–17:00/);
  assert.match(message.text, /https:\/\/sahalak\.example\/worker\/applications/);
});

test("escapes dynamic values in HTML and rejects unsupported app URL protocols", () => {
  const message = buildWorkerAcceptanceEmail({
    workerName: "<Asha>",
    workerEmail: "asha@example.test",
    shopName: "<img src=x onerror=alert(1)>",
    role: "Cashier",
    shiftDate: "2026-12-12",
    startTime: "09:00",
    endTime: "17:00",
  });

  assert.match(message.html, /&lt;Asha&gt;/);
  assert.match(message.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(message.html, /<img /);
  assert.throws(() => buildWorkerAcceptanceEmail({
    workerName: "Asha",
    workerEmail: "asha@example.test",
    shopName: "Shop",
    role: "Cashier",
    shiftDate: "2026-12-12",
    startTime: "09:00",
    endTime: "17:00",
    appBaseUrl: "javascript:alert(1)",
  }));
});

test("delivers only when email is configured and treats mail failure as non-fatal", async () => {
  let sends = 0;
  const details = {
    workerName: "Asha",
    workerEmail: "asha@example.test",
    shopName: "Corner Shop",
    role: "Cashier",
    shiftDate: "2026-12-12",
    startTime: "09:00",
    endTime: "17:00",
  };
  const sendMail = async () => { sends += 1; };
  const logger = { error() {} };

  assert.equal(await deliverWorkerAcceptanceEmail(details, { sendMail, isConfigured: () => false, logger }), false);
  assert.equal(sends, 0);
  assert.equal(await deliverWorkerAcceptanceEmail(details, { sendMail, isConfigured: () => true, logger }), true);
  assert.equal(sends, 1);

  const failed = await deliverWorkerAcceptanceEmail(details, {
    sendMail: async () => { throw Object.assign(new Error("SMTP unavailable"), { code: "ECONNECTION" }); },
    isConfigured: () => true,
    logger,
  });
  assert.equal(failed, false);
});
