import { z } from "zod";

const encodedKeyPattern = /^[A-Za-z0-9_-]+={0,2}$/;
const p256dhSchema = z.string().min(80).max(128).regex(encodedKeyPattern);
const authSchema = z.string().min(16).max(64).regex(encodedKeyPattern);

export const pushEndpointSchema = z.string().min(16).max(4096).url().refine((value) => {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const supportedPushHost = host === "fcm.googleapis.com"
      || host === "push.services.mozilla.com"
      || host === "updates.push.services.mozilla.com"
      || host === "web.push.apple.com"
      || host.endsWith(".notify.windows.com");
    return url.protocol === "https:"
      && !url.username
      && !url.password
      && (!url.port || url.port === "443")
      && supportedPushHost;
  } catch {
    return false;
  }
}, "Use a supported browser push-service endpoint.");

export const pushSubscriptionSchema = z.object({
  endpoint: pushEndpointSchema,
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: p256dhSchema,
    auth: authSchema,
  }).strict(),
}).strict();

export const pushSubscriptionRemovalSchema = z.object({
  endpoint: pushEndpointSchema,
}).strict();
