"use client";

import { useEffect, useState } from "react";

const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-xl bg-[#A31C1B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#bf2925] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-60";
const secondaryButtonClass = "inline-flex min-h-11 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-5 text-sm font-bold text-[#F5F5F2] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0a19c] motion-reduce:transition-none disabled:cursor-wait disabled:opacity-60";

function decodeVapidPublicKey(value) {
  const padded = `${value}${"=".repeat((4 - value.length % 4) % 4)}`;
  const base64 = padded.replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

async function getPushSupport() {
  if (typeof window === "undefined") return false;
  return Boolean(
    window.isSecureContext
      && "serviceWorker" in navigator
      && "PushManager" in window
      && "Notification" in window,
  );
}

export default function WorkerPushControls({ vapidPublicKey }) {
  const [checking, setChecking] = useState(true);
  const [supported, setSupported] = useState(false);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [permission, setPermission] = useState("default");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function inspectDevice() {
      const isSupported = await getPushSupport();
      if (!active) return;
      setSupported(isSupported);
      if (!isSupported) {
        setChecking(false);
        return;
      }

      setPermission(Notification.permission);
      try {
        const registration = await navigator.serviceWorker.getRegistration("/");
        const subscription = await registration?.pushManager?.getSubscription();
        if (subscription) {
          setHasSubscription(true);
          if (Notification.permission === "granted") {
            const response = await fetch("/api/worker/push-subscriptions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              cache: "no-store",
              body: JSON.stringify(subscription.toJSON()),
            });
            const result = await response.json().catch(() => null);
            if (!response.ok) throw new Error(result?.error || "Could not sync this device's push subscription.");
          }
        }
      } catch (cause) {
        if (active) setError(cause.message || "Could not check push status on this device.");
      } finally {
        if (active) setChecking(false);
      }
    }
    inspectDevice();
    return () => { active = false; };
  }, []);

  async function enablePush() {
    setError("");
    setMessage("");
    if (!supported) {
      setError("Push notifications require a supported browser and a secure HTTPS connection.");
      return;
    }
    if (!vapidPublicKey) {
      setError("Push setup is incomplete. Please contact support.");
      return;
    }
    setBusy(true);
    try {
      const permissionResult = Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
      setPermission(permissionResult);
      if (permissionResult !== "granted") {
        throw new Error(permissionResult === "denied"
          ? "Push permission is blocked in this browser. Change the site permission in browser settings to enable it."
          : "Push permission was not granted.");
      }

      const registration = await navigator.serviceWorker.register("/worker-push-sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      let createdHere = false;
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidPublicKey(vapidPublicKey),
        });
        createdHere = true;
      }

      const response = await fetch("/api/worker/push-subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify(subscription.toJSON()),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        if (createdHere) await subscription.unsubscribe().catch(() => false);
        throw new Error(result?.error || "Could not save this device's push subscription.");
      }
      setHasSubscription(true);
      setMessage("Push is enabled for this device. Your alert pause setting still controls whether matching alerts are sent.");
    } catch (cause) {
      setError(cause.message || "Could not enable push on this device.");
    } finally {
      setBusy(false);
    }
  }

  async function disablePush() {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager?.getSubscription();
      if (subscription) {
        const response = await fetch("/api/worker/push-subscriptions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || "Could not remove this device's push subscription.");
        await subscription.unsubscribe();
      }
      setHasSubscription(false);
      setMessage("Push is disabled for this device. Other devices are unchanged.");
    } catch (cause) {
      setError(cause.message || "Could not disable push on this device.");
    } finally {
      setBusy(false);
    }
  }

  const summary = checking
    ? "Checking this device…"
    : !supported
      ? "Push requires a supported browser and a secure HTTPS connection."
      : !vapidPublicKey
        ? "Push setup is incomplete. Please contact support."
      : permission === "denied"
        ? "Browser permission is blocked. You can remove this device subscription here; change site permissions in your browser to enable it again."
        : hasSubscription
          ? "Push is enabled for this device. Other devices have separate subscriptions."
          : "Push is off on this device. You can enable it here when you are ready.";

  return (
    <section className="mt-5 rounded-2xl border border-white/15 bg-[linear-gradient(145deg,rgba(23,23,23,.97),rgba(11,33,26,.96))] p-5 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-6" aria-labelledby="worker-push-title">
      <h2 id="worker-push-title" className="mb-2 text-lg font-bold">Push on this device</h2>
      <p className="mb-4 text-sm leading-relaxed text-[#C3CBC6]">Enable browser notifications for this device. This does not change your global matching alert pause setting.</p>
      <p className="mb-4 text-sm text-[#C3CBC6]" aria-live="polite">{summary}</p>
      {error && <p role="alert" className="mb-4 rounded-xl border border-[#ffb6ae]/30 bg-[#A31C1B]/10 p-3 text-sm text-[#ffd2cc]">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-xl border border-[#76B889]/25 bg-[#76B889]/10 p-3 text-sm text-[#B9E4C5]">{message}</p>}
      {hasSubscription ? (
        <button type="button" disabled={checking || busy || !supported} onClick={disablePush} className={secondaryButtonClass}>
          {busy ? "Updating…" : "Disable on this device"}
        </button>
      ) : (
        <button type="button" disabled={checking || busy || !supported || !vapidPublicKey || permission === "denied"} onClick={enablePush} className={buttonClass}>
          {busy ? "Enabling…" : "Enable push on this device"}
        </button>
      )}
    </section>
  );
}
