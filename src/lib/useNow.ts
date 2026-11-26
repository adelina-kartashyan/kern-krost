"use client";

import { useEffect, useState } from "react";

/**
 * Current time, refreshed every `everyMs`. Null on the server and first render,
 * so time-based text never causes a hydration mismatch.
 */
export function useNow(everyMs = 60_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}
