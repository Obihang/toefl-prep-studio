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

function Countdown({ deadline, finish }: { deadline: number; finish: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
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
  }, [deadline, finish]);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  return <strong role="timer" className={'font-mono text-xl ' + (seconds <= 60 ? 'text-rose-700' : 'text-teal-900')}>
    {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
  </strong>;
}

export function TimedSection({ types, minutes, fetching, enableFetching, queued, generate, accept, renderTask, exit, history }: Props) {
  const section = TASK_DEFINITIONS.find(t => t.id === types[0])!.section;
  const [item, setItem] = useState<{ type: TaskTypeId; task: any; deadline: number }>();
  const [status, setStatus] = useState('Loading unseen tasks…');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(true);
  const [results, setResults] = useState<string[]>([]);
  const run = useRef({
    token: 0, remaining: minutes * 60000, cursor: 0, shown: 0, submitted: 0,
    seen: new Set<string>(), synced: false,
  }).current;

  function finish() {
    run.token++;
    setDone(item && item.deadline <= Date.now() ? 'Time’s up' : 'Session finished');
    window.scrollTo(0, 0);
  }

  async function next(allowAI = fetching) {
    const token = ++run.token;
    if (item) {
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
        const pools = types.map(type => [...getLoadedCuratedTasks(type, 'all', 'all', 'exam'), ...queued(type)]);
        // A shared copy can have a different ID and title from the original.
        pools.forEach((pool, i) => pool.forEach(task => {
          if (isQuestionCompleted(task, excluded)) excluded.add(getQuestionContentSignature(types[i], task));
        }));
        for (let offset = 0; offset < (generated ? 1 : types.length); offset++) {
          const index = (run.cursor + offset) % types.length;
          const type = types[index];
          const fresh = (generated ? [generated] : pools[index]).filter(task =>
            task && !task.isFallback && !(task.reportCount >= 3) &&
            (!task.taskType || canonicalizeTaskType(task.taskType) === type) &&
            !isQuestionCompleted(task, excluded) && !excluded.has(getQuestionContentSignature(type, task))
          );
          if (fresh.length) return { type, index, raw: pickPracticeItem(fresh, 'exam', 'all') };
        }
      };
      let choice = find();
      if (!choice && !run.synced) {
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
        const raw = await generate(types[run.cursor]);
        if (token !== run.token) return;
        choice = raw && find(raw);
        if (!choice) {
          setStatus('AI returned no fresh task. Check your practice API settings or quota and retry.');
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
      setItem({ type, task, deadline: Date.now() + run.remaining });
    } catch {
      if (token === run.token) setStatus('Could not prepare a fresh task. Check your connection and practice API settings, then retry.');
    } finally {
      if (token === run.token) setBusy(false);
    }
  }

  useEffect(() => {
    void next();
    return () => { run.token++; };
  }, []);

  useEffect(() => {
    if (item && !done) return () => { stopSpeaking(); };
  }, [item, done]);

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
        <span>Task {number} · {TASK_DEFINITIONS.find(t => t.id === item.type)?.shortName}</span>
        <Countdown deadline={item.deadline} finish={finish} />
      </> : <span>Timer paused</span>}
      <button className={secondary} onClick={finish}>End session</button>
    </header>
    {item ? renderTask(item.type, item.task, () => void next(), () => {
      if (number !== run.shown || number === run.submitted) return;
      run.submitted = number;
      markQuestionCompleted(item.task);
      const record = getPracticeHistory().find(r => r.taskTitle === item.task.title && r.section === section);
      const score = record ? ' · ' + (record.rawScore ?? record.score) + '/' + (record.rawMaxScore ?? record.maxScore) : '';
      setResults(prev => [...prev, (item.task.title || item.type) + score]);
    }) : <div className="bg-white border rounded-xl p-6 space-y-4">
      <p role="status">{status}</p>
      {!busy && <button className={primary} onClick={() => {
        if (!fetching) enableFetching();
        void next(true);
      }}>{fetching ? 'Retry' : 'Turn on AI fetching and continue'}</button>}
    </div>}
  </>;
}
