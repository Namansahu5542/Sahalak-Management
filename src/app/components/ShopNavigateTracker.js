"use client";

export default function ShopNavigateTracker({ shopId, children }) {
  function track(event) {
    const link = event.target.closest?.('a[href*="/maps/dir/"]');
    if (!link) return;
    const payload = new Blob([JSON.stringify({ shopId, kind: "navigate" })], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/public/shop-events", payload)) {
      fetch("/api/public/shop-events", { method: "POST", headers: { "content-type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
    }
  }
  return <div onClickCapture={track}>{children}</div>;
}
