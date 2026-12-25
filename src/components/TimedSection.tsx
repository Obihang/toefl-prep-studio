import { BreakContext } from './useAttemptTiming';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { stopSpeaking } from '../utils/audioSpeech';
import { TASK_DEFINITIONS, type TaskTypeId } from '../types/taskTypes';
import { getCompletedQuestionIds, getPracticeHistory, isQuestionCompleted, markQuestionCompleted } from '../utils/scoreTracker';
import { getDeletedQuestionIds, getLoadedCuratedTasks, getQuestionContentSignature, loadCuratedShard, syncCuratedQuestionBank } from '../utils/questionBankStorage';
import { canonicalizeTaskType, normalizeTaskData } from '../utils/taskNormalizer';
import { pickPracticeItem } from '../utils/examTopics';

interface Props {
  types: TaskTypeId[];
  minutes: number;
  fetching: boolean;
  enableFetching: () => void;
  queued: (type: TaskTypeId) => any[];
  generate: (type: TaskTypeId) => Promise<any>;
  accept: (type: TaskTypeId, task: any, generated: boolean) => void;
  renderTask: (type: TaskTypeId, task: any, next: () => void, complete: () => void) => ReactNode;
  exit: () => void;
  history: () => void;
}

const primary = 'rounded-lg bg-teal-800 hover:bg-teal-900 text-white font-semibold px-4 py-2 cursor-pointer';
const secondary = 'rounded-lg border border-slate-300 px-3 py-2 hover:bg-slate-100 cursor-pointer';

function Countdown({ deadline, finish, pausedAt }: { deadline: number; finish: () => void; pausedAt: number | null }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (pausedAt !== null) return;
    const tick = () => {
      const time = Date.now();
      if (time >= deadline) finish();
      else setNow(time);
    };
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [deadline, finish, pausedAt]);
  const seconds = Math.max(0, Math.ceil((deadline - (pausedAt ?? now)) / 1000));
  return <strong role="timer" className={'font-mono text-xl ' + (seconds <= 60 ? 'text-rose-700' : 'text-teal-900')}>
    {pausedAt !== null && 'Paused · '}{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
  </strong>;
}

export function TimedSection({ types, minutes, fetching, enableFetching, queued, generate, accept, renderTask, exit, history }: Props) {
  const section = TASK_DEFINITIONS.find(t => t.id === types[0])!.section;
  const [item, setItem] = useState<{ type: TaskTypeId; task: any; prefetched: boolean; deadline: number }>();
  const [status, setStatus] = useState('Loading unseen tasks…');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(true);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const run = useRef({
    pausedMs: 0, token: 0, remaining: minutes * 60000, cursor: 0, shown: 0, submitted: 0,
    seen: new Set<string>(), synced: false,
  }).current;

  // Timed practice owns one pending request. Next joins it even on a fast skip.
  const ahead = useRef<{ type: TaskTypeId; promise: Promise<any> } | null>(null);
  const retryTimer = useRef<number | undefined>(undefined);

  function cancelPending() {
    window.clearTimeout(retryTimer.current);
    ahead.current = null;
    run.token++;
  }

  function prepare(type: TaskTypeId) {
    if (ahead.current?.type !== type) {
      const promise = generate(type).catch(() => null);
      ahead.current = { type, promise };
    }
    return ahead.current.promise;
  }

  function finish() {
    cancelPending();
    setDone(pausedAt === null && item && item.deadline <= Date.now() ? 'Time’s up' : 'Session finished');
    window.scrollTo(0, 0);
  }

  function togglePause() {
    if (!item || mediaBusy) return;
    const now = Date.now();
    if (pausedAt === null) {
      if (now >= item.deadline) return finish();
      setPausedAt(now);
    } else {
      const elapsed = now - pausedAt;
      run.pausedMs += elapsed;
      setItem({ ...item, deadline: item.deadline + elapsed });
      setPausedAt(null);
    }
  }

  async function next(allowAI = fetching, attempt = 0) {
    if (pausedAt !== null) return;
    const token = ++run.token;
    if (item && attempt === 0) {
      run.remaining = item.deadline - Date.now();
      if (run.remaining <= 0) return finish();
    }
    setItem(undefined);
    setBusy(true);
    setStatus('Looking for an unseen task…');
    window.scrollTo(0, 0);
    try {
      if (!run.shown) await Promise.all(types.map(type => loadCuratedShard(type, 'exam')));
      if (token !== run.token) return;
      const find = (generated?: any) => {
        const excluded = new Set([...getCompletedQuestionIds(), ...getDeletedQuestionIds(), ...run.seen]);
        const bank = types.map(type => getLoadedCuratedTasks(type, 'all', 'all', 'exam'));
        const cache = types.map(type => queued(type));
        const pools = bank.map((tasks, i) => [...tasks, ...cache[i]]);
        // A shared copy can have a different ID and title from the original.
        pools.forEach((pool, i) => pool.forEach(task => {
          if (isQuestionCompleted(task, excluded)) excluded.add(getQuestionContentSignature(types[i], task));
        }));
        // Rotate across the section before spending a prefetched task.
        for (const source of generated ? [types.map(() => [generated])] : [bank, cache]) {
          for (let offset = 0; offset < (generated ? 1 : types.length); offset++) {
            const index = (run.cursor + offset) % types.length;
            const type = types[index];
            const fresh = source[index].filter(task =>
              task && !task.isFallback && !(task.reportCount >= 3) &&
              (!task.taskType || canonicalizeTaskType(task.taskType) === type) &&
              !isQuestionCompleted(task, excluded) && !excluded.has(getQuestionContentSignature(type, task))
            );
            if (fresh.length) return { type, index, raw: pickPracticeItem(fresh, 'exam', 'all') };
          }
        }
      };
      let choice = find();
      if (!choice && !run.synced && !ahead.current && attempt === 0) {
        setStatus('Checking the shared Exam bank…');
        await Promise.race([
          syncCuratedQuestionBank('exam').catch(() => undefined),
          new Promise(resolve => window.setTimeout(resolve, 5000)),
        ]);
        if (token !== run.token) return;
        run.synced = true;
        choice = find();
      }
      const generated = !choice;
      if (!choice) {
        if (!allowAI) {
          setStatus('No unseen tasks remain. Turn on AI fetching to continue with a fresh task.');
          return;
        }
        setStatus('Generating a new task with AI…');
        const raw = await prepare(types[run.cursor]);
        if (token !== run.token) return;
        ahead.current = null;
        choice = raw && find(raw);
        if (!choice) {
          if (attempt < 2) {
            const seconds = attempt === 0 ? 30 : 60;
            setStatus(`No fresh task yet. Automatically retrying in ${seconds} seconds (${attempt + 1}/2). Your time is saved.`);
            retryTimer.current = window.setTimeout(() => {
              retryTimer.current = undefined;
              if (token === run.token) void next(true, attempt + 1);
            }, seconds * 1000);
          } else {
            setStatus('Automatic retries paused. Check your practice API settings or quota, then retry.');
          }
          return;
        }
      }
      const { type, index, raw } = choice;
      const task = normalizeTaskData(raw, type);
      accept(type, raw, generated);
      run.cursor = (index + 1) % types.length;
      run.shown++;
      run.seen.add(getQuestionContentSignature(type, raw));
      for (const key of [task.id, task.questionDocId, task.title]) {
        if (key) run.seen.add(String(key).trim().toLowerCase());
      }
      run.pausedMs = 0;
      setItem({ type, task, prefetched: Boolean(raw.isPrefetched), deadline: Date.now() + run.remaining });
      // Only replenish when the section has no usable bank or queued item left.
      if (allowAI && !find()) void prepare(types[run.cursor]);
    } catch {
      if (token === run.token) setStatus('Could not prepare a fresh task. Check your connection and practice API settings, then retry.');
    } finally {
      if (token === run.token && retryTimer.current === undefined) setBusy(false);
    }
  }

  useEffect(() => {
    void next();
    return cancelPending;
  }, []);

  useEffect(() => {
    if (item && !done) return () => { stopSpeaking(); };
  }, [item?.task, done]);

  const paused = pausedAt !== null;
  // Task views register global keyboard shortcuts, including capture listeners.
  useEffect(() => {
    if (!paused) return;
    const block = (event: KeyboardEvent) => event.stopImmediatePropagation();
    window.addEventListener('keydown', block, true);
    return () => window.removeEventListener('keydown', block, true);
  }, [paused]);

  if (done) return <section className="rounded-xl border bg-white p-6 space-y-4">
    <h1 className="text-xl font-bold">{section} · {done}</h1>
    <p>{results.length} submitted out of {run.shown} tasks shown. Unsubmitted answers are not scored.</p>
    <ol className="list-decimal pl-6 space-y-1">{results.map((result, i) => <li key={i}>{result}</li>)}</ol>
    <div className="flex gap-3"><button className={primary} onClick={exit}>Back to Exam</button>
      <button className={secondary} onClick={history}>Review score history</button></div>
  </section>;

  const number = run.shown;
  return <>
    <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-white p-3 shadow-sm">
      <strong>Timed {section} · {minutes} min</strong>
      {item ? <>
        <span>Task {number} · {TASK_DEFINITIONS.find(t => t.id === item.type)?.shortName}{item.prefetched && ' · Prefetched'}</span>
        <Countdown deadline={item.deadline} finish={finish} pausedAt={pausedAt} />
        <button className={primary} disabled={mediaBusy} onClick={togglePause}>
          {paused ? 'Resume' : mediaBusy ? 'Pause after audio' : 'Pause'}
        </button>
      </> : <span>Timer paused</span>}
      <button className={secondary} onClick={finish}>End session</button>
    </header>
    {paused && <p role="status" className="p-6">Session paused. Resume to continue with your answers.</p>}
    {item ? <BreakContext.Provider value={{ pausedAt, pausedMs: run.pausedMs, setMediaBusy }}>
      <div hidden={paused}>{renderTask(item.type, item.task, () => void next(), () => {
      if (number !== run.shown || number === run.submitted) return;
      run.submitted = number;
      markQuestionCompleted(item.task);
      const record = getPracticeHistory().find(r => r.taskTitle === item.task.title && r.section === section);
      const score = record ? ' · ' + (record.rawScore ?? record.score) + '/' + (record.rawMaxScore ?? record.maxScore) : '';
      setResults(prev => [...prev, (item.task.title || item.type) + score]);
    })}</div></BreakContext.Provider> : <div className="bg-white border rounded-xl p-6 space-y-4">
      <p role="status">{status}</p>
      {!busy && <button className={primary} onClick={() => {
        if (!fetching) enableFetching();
        void next(true);
      }}>{fetching ? 'Retry' : 'Turn on AI fetching and continue'}</button>}
    </div>}
  </>;
}
