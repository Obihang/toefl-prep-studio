import { useLayoutEffect, useState, useRef, useEffect } from 'react';
export type Result = { points: number; possible: number; items?: unknown[]; section?: string; title?: string; startedAt?: string; submittedAt?: string; elapsedMs?: number };

// Count separate visits to the same page without charging time spent on the review grid.
export function useItemTiming(index: number) {
  const visits = useRef(new Map<number, { start: number; last: number; total: number; end?: number }>());
  useLayoutEffect(() => {
    if (index < 0) return;
    const start = Date.now();
    const row = { start: visits.current.get(index)?.start ?? start, last: start,
      total: visits.current.get(index)?.total ?? 0, end: undefined as number | undefined };
    visits.current.set(index, row);
    return () => {
      row.end = Date.now();
      row.total += row.end - row.last;
    };
  }, [index]);
  return (i: number) => {
    const row = visits.current.get(i);
    if (!row) return { viewed: false, elapsedMs: 0 };
    return { viewed: true, startedAt: new Date(row.start).toISOString(),
      lastViewedAt: new Date(row.end ?? Date.now()).toISOString(),
      elapsedMs: row.total + (row.end === undefined ? Date.now() - row.last : 0) };
  };
}
export type Submit = (result: Result) => void;
export const primary =
  'rounded-lg bg-teal-700 text-white px-5 py-2 font-semibold hover:bg-teal-800 disabled:opacity-40';
export const secondary =
  'rounded-lg border border-slate-300 px-4 py-2 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40';
export const columns = 'grid gap-6 md:grid-cols-2 items-start leading-7';

export function Clock({ seconds, expire }: { seconds: number; expire: () => void }) {
  const latest = useRef(expire);
  latest.current = expire;
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const deadline = Date.now() + seconds * 1000;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) {
        clearInterval(id);
        latest.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [seconds]);
  return (
    <span
      role="timer"
      className={
        'font-mono text-lg font-bold rounded px-3 py-1 ' +
        (left <= 60
          ? 'bg-red-100 text-red-800'
          : left <= 300 && seconds > 300
            ? 'bg-amber-100 text-amber-900'
            : 'bg-slate-100 text-slate-800')
      }
    >
      {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
    </span>
  );
}
