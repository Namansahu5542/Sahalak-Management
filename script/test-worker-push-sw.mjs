import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("../public/worker-push-sw.js", import.meta.url), "utf8");

function createWorkerHarness({ permission = "granted", clients = [] } = {}) {
  const listeners = new Map();
  const notifications = [];
  const openedWindows = [];
  const self = {
    location: { origin: "https://sahalak.example" },
    Notification: { permission },
    registration: {
      showNotification(title, options) {
        notifications.push({ title, options });
        return Promise.resolve();
      },
    },
    clients: {
      matchAll: async () => clients,
      openWindow: async (url) => {
        openedWindows.push(url);
        return { url };
      },
    },
    addEventListener(type, handler) {
      listeners.set(type, handler);
    },
  };
  vm.runInNewContext(source, { self, URL, Promise, Number, Math });
  return { listeners, notifications, openedWindows };
}

function makePushEvent(value, malformed = false) {
  return {
    data: value === undefined ? null : {
      json() {
        if (malformed) throw new Error("invalid json");
        return value;
      },
    },
    waitUntil(promise) { this.promise = promise; },
  };
}

test("shows a safe fallback for empty, malformed, and unexpected push payloads", async () => {
  for (const event of [
    makePushEvent(),
    makePushEvent(null, true),
    makePushEvent({ type: "unexpected" }),
  ]) {
    const harness = createWorkerHarness();
    harness.listeners.get("push")(event);
    await event.promise;
    assert.equal(harness.notifications[0].title, "New Sahalak work matches");
    assert.match(harness.notifications[0].options.body, /worker inbox/);
    assert.equal(harness.notifications[0].options.data.path, "/worker/inbox");
  }
});

test("shows a bounded request count for the agreed payload shape", async () => {
  const harness = createWorkerHarness();
  const event = makePushEvent({ type: "worker_matches", count: 3 });
  harness.listeners.get("push")(event);
  await event.promise;
  assert.equal(harness.notifications[0].options.body, "3 new matching requests are available in your worker inbox.");

  const capped = createWorkerHarness();
  const cappedEvent = makePushEvent({ type: "worker_matches", count: 10000 });
  capped.listeners.get("push")(cappedEvent);
  await cappedEvent.promise;
  assert.equal(capped.notifications[0].options.body, "999 new matching requests are available in your worker inbox.");
});

test("does not display notifications unless permission is granted", () => {
  const harness = createWorkerHarness({ permission: "denied" });
  harness.listeners.get("push")(makePushEvent({ type: "worker_matches", count: 1 }));
  assert.equal(harness.notifications.length, 0);
});

test("notification clicks navigate an existing same-origin tab to the inbox", async () => {
  const navigated = [];
  const focused = [];
  const existing = {
    url: "https://sahalak.example/worker/activate",
    async navigate(url) {
      navigated.push(url);
      this.url = url;
      return this;
    },
    async focus() { focused.push(this.url); return this; },
  };
  const harness = createWorkerHarness({ clients: [existing] });
  let closed = false;
  const event = {
    notification: { close() { closed = true; }, data: { path: "https://attacker.example" } },
    waitUntil(promise) { this.promise = promise; },
  };
  harness.listeners.get("notificationclick")(event);
  await event.promise;
  assert.equal(closed, true);
  assert.deepEqual(navigated, ["https://sahalak.example/worker/inbox"]);
  assert.deepEqual(focused, ["https://sahalak.example/worker/inbox"]);
  assert.deepEqual(harness.openedWindows, []);
});

test("notification clicks open the fixed inbox when no app tab exists", async () => {
  const harness = createWorkerHarness();
  const event = {
    notification: { close() {}, data: { path: "/unexpected" } },
    waitUntil(promise) { this.promise = promise; },
  };
  harness.listeners.get("notificationclick")(event);
  await event.promise;
  assert.deepEqual(harness.openedWindows, ["https://sahalak.example/worker/inbox"]);
});
