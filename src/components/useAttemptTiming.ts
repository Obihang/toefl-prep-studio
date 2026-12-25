import { createContext, useContext, useLayoutEffect, useState } from 'react';

export const BreakContext = createContext<{
  pausedAt: number | null;
  pausedMs: number;
  setMediaBusy?: (busy: boolean) => void;
}>({ pausedAt: null, pausedMs: 0 });

// Task views are keyed by question and attempt. Capture the end before async grading.
export function useAttemptTiming(mediaBusy = false) {
  const { pausedAt, pausedMs, setMediaBusy } = useContext(BreakContext);
  const [clock] = useState(() => ({ start: Date.now(), pausedAt, pausedMs }));
  useLayoutEffect(() => {
    clock.pausedAt = pausedAt;
    clock.pausedMs = pausedMs;
  }, [clock, pausedAt, pausedMs]);
  useLayoutEffect(() => {
    setMediaBusy?.(mediaBusy);
    return () => setMediaBusy?.(false);
  }, [mediaBusy, setMediaBusy]);

  function submitTime() {
    const end = clock.pausedAt ?? Date.now();
    return {
      startedAt: new Date(clock.start).toISOString(),
      submittedAt: new Date(end).toISOString(),
      timeSpentSeconds: Math.max(0, Math.round((end - clock.start - clock.pausedMs) / 1000)),
    };
  }
  return { submitTime, paused: pausedAt !== null, isPaused: () => clock.pausedAt !== null };
}
