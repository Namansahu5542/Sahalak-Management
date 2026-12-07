import assert from "node:assert/strict";
import test from "node:test";
import { attachVisibleTabRefresh } from "../src/app/components/visible-tab-refresh.mjs";

function eventTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
    emit(type) { listeners.get(type)?.(); },
    has(type) { return listeners.has(type); },
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

test("hidden tabs do not refetch and visible paired events coalesce", async () => {
  const windowObject = eventTarget();
  const documentObject = eventTarget();
  documentObject.visibilityState = "hidden";
  let time = 10_000;
  let calls = 0;
  attachVisibleTabRefresh({ onRefresh: () => { calls += 1; }, windowObject, documentObject, now: () => time });

  documentObject.emit("visibilitychange");
  windowObject.emit("focus");
  await flush();
  assert.equal(calls, 0);

  documentObject.visibilityState = "visible";
  documentObject.emit("visibilitychange");
  windowObject.emit("focus");
  await flush();
  assert.equal(calls, 1);

  time += 1001;
  windowObject.emit("focus");
  await flush();
  assert.equal(calls, 2);
});

test("cleanup removes focus and visibility listeners", () => {
  const windowObject = eventTarget();
  const documentObject = eventTarget();
  const cleanup = attachVisibleTabRefresh({ onRefresh() {}, windowObject, documentObject });
  cleanup();
  assert.equal(windowObject.has("focus"), false);
  assert.equal(documentObject.has("visibilitychange"), false);
});
