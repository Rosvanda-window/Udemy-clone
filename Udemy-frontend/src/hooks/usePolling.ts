import { useCallback, useEffect, useRef, useState } from "react";

export interface UsePollingOptions<T> {
  /** Milliseconds between calls (default 3000). */
  intervalMs?: number;
  /** Stop polling once this returns true for the latest data. */
  until?: (data: T) => boolean;
  /** Start/stop from outside (default true). */
  enabled?: boolean;
  /** Stop after this many consecutive errors (default 5). */
  maxErrors?: number;
}

export interface UsePollingResult<T> {
  data: T | undefined;
  error: unknown;
  isPolling: boolean;
  stop: () => void;
}

/**
 * Call `fetcher` every `intervalMs` until `until(data)` is true, `stop()` is called,
 * too many errors happen, or the component unmounts. Used for live status (e.g. KHQR payment).
 */
export function usePolling<T>(
  fetcher: () => Promise<T>,
  { intervalMs = 3000, until, enabled = true, maxErrors = 5 }: UsePollingOptions<T> = {},
): UsePollingResult<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);
  const [stopped, setStopped] = useState(false);

  // Keep the latest callbacks without restarting the loop.
  const fetcherRef = useRef(fetcher);
  const untilRef = useRef(until);
  useEffect(() => {
    fetcherRef.current = fetcher;
    untilRef.current = until;
  });

  const stop = useCallback(() => setStopped(true), []);
  const isPolling = enabled && !stopped;

  useEffect(() => {
    if (!isPolling) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let errors = 0;

    const tick = async () => {
      try {
        const result = await fetcherRef.current();
        if (cancelled) return;
        errors = 0;
        setData(result);
        setError(undefined);
        if (untilRef.current?.(result)) {
          setStopped(true);
          return;
        }
      } catch (err) {
        if (cancelled) return;
        errors += 1;
        setError(err);
        if (errors >= maxErrors) {
          setStopped(true);
          return;
        }
      }
      if (!cancelled) timer = setTimeout(tick, intervalMs);
    };

    void tick();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isPolling, intervalMs, maxErrors]);

  return { data, error, isPolling, stop };
}
