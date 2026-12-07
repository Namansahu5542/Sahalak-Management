"use client";

import { useEffect, useRef } from "react";
import { attachVisibleTabRefresh } from "./visible-tab-refresh.mjs";

/** Refresh the owning component when a visible tab regains focus; never poll in the background. */
export function useVisibleTabRefresh(refresh, enabled = true) {
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return undefined;
    return attachVisibleTabRefresh({
      onRefresh: () => refreshRef.current(),
      windowObject: window,
      documentObject: document,
    });
  }, [enabled]);
}
