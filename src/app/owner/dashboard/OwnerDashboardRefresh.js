"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function OwnerDashboardRefresh() {
  const router = useRouter();
  const [refreshSignal, setRefreshSignal] = useState(0);

  useEffect(() => {
    let lastSignalAt = 0;

    function signalRefresh() {
      if (document.visibilityState !== "visible") return;

      // Focus and visibilitychange often fire together; coalesce them into one refresh.
      const now = Date.now();
      if (now - lastSignalAt < 1000) return;
      lastSignalAt = now;
      setRefreshSignal((signal) => signal + 1);
    }

    window.addEventListener("focus", signalRefresh);
    document.addEventListener("visibilitychange", signalRefresh);

    return () => {
      window.removeEventListener("focus", signalRefresh);
      document.removeEventListener("visibilitychange", signalRefresh);
    };
  }, []);

  useEffect(() => {
    if (refreshSignal > 0) router.refresh();
  }, [refreshSignal, router]);

  return null;
}
