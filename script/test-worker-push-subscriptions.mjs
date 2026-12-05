import assert from "node:assert/strict";
import test from "node:test";
import {
  pushEndpointSchema,
  pushSubscriptionRemovalSchema,
  pushSubscriptionSchema,
} from "../src/app/lib/worker/push-subscription-validation.mjs";

const validSubscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/test-token",
  expirationTime: null,
  keys: {
    p256dh: "BEl62iUYgUivxIkv69yViEuiBIa40HI8YqS6q0aU9nABEl62iUYgUivxIkv69yViEuiBIa40HI8YqS6q0aU9nA",
    auth: "tBHItJI5txDk6wX9x3Uuvw",
  },
};

test("accepts subscriptions from supported HTTPS push providers", () => {
  for (const endpoint of [
    "https://fcm.googleapis.com/fcm/send/test-token",
    "https://updates.push.services.mozilla.com/wpush/v2/test-token",
    "https://web.push.apple.com/test-token",
    "https://wns2-example.notify.windows.com/w/?token=test-token",
  ]) {
    assert.equal(pushEndpointSchema.safeParse(endpoint).success, true, endpoint);
  }
  assert.equal(pushSubscriptionSchema.safeParse(validSubscription).success, true);
});

test("rejects insecure, unknown, and nonstandard push endpoints", () => {
  for (const endpoint of [
    "http://fcm.googleapis.com/fcm/send/test-token",
    "https://localhost/push",
    "https://127.0.0.1/push",
    "https://push.attacker.example/subscribe",
    "https://fcm.googleapis.com:8443/fcm/send/test-token",
  ]) {
    assert.equal(pushEndpointSchema.safeParse(endpoint).success, false, endpoint);
  }
});

test("requires both subscription keys and rejects extra fields", () => {
  assert.equal(pushSubscriptionSchema.safeParse({ ...validSubscription, keys: { p256dh: validSubscription.keys.p256dh } }).success, false);
  assert.equal(pushSubscriptionSchema.safeParse({ ...validSubscription, accountId: "other-user" }).success, false);
  assert.equal(pushSubscriptionRemovalSchema.safeParse({ endpoint: validSubscription.endpoint }).success, true);
});
