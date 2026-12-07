export function attachVisibleTabRefresh({ onRefresh, windowObject, documentObject, now = () => Date.now() }) {
  let lastRefreshAt = 0;
  let inFlight = false;

  function signalRefresh() {
    if (documentObject.visibilityState !== "visible" || inFlight) return;
    const currentTime = now();
    if (currentTime - lastRefreshAt < 1000) return;
    lastRefreshAt = currentTime;
    inFlight = true;
    Promise.resolve()
      .then(onRefresh)
      .catch(() => {})
      .finally(() => { inFlight = false; });
  }

  windowObject.addEventListener("focus", signalRefresh);
  documentObject.addEventListener("visibilitychange", signalRefresh);

  return () => {
    windowObject.removeEventListener("focus", signalRefresh);
    documentObject.removeEventListener("visibilitychange", signalRefresh);
  };
}
