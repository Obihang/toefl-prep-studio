import { loadSupplement, type Supplement } from './Supplement';
import { useEffect, useRef, useState } from 'react';
import type { AdaptiveTrack, ExamTaskBundle } from '../ExamEngine';
import { Objective } from './Objective';
import { Writing } from './Writing';
import { Speaking, makeVoices } from './Audio';
import { stopSpeaking } from '../../utils/audioSpeech';

type Section = 'Reading' | 'Listening' | 'Speaking' | 'Writing';
type Scores = Record<Section, number>;
interface Props {
  bundle: ExamTaskBundle;
  accelerated: boolean;
  onRoute: (section: 'Reading' | 'Listening', track: AdaptiveTrack) => void;
  onFinish: (scores: Scores, details: Result[]) => void;
  onExit: () => void;
}
import { primary, type Result, type Submit } from './Controls';
const stages = [
  ['Reading', 'Module 1', 900, 450],
  ['Reading', 'Module 2', 900, 450],
  ['Listening', 'Module 1', 870, 450],
  ['Listening', 'Module 2', 870, 450],
  ['Writing', 'Build a Sentence', 360, 150],
  ['Writing', 'Write an Email', 420, 180],
  ['Writing', 'Academic Discussion', 600, 270],
  ['Speaking', 'Listen and Repeat', 0, 0],
  ['Speaking', 'Take an Interview', 0, 0],
] as const;
export function MockRun({ bundle, accelerated, onRoute, onFinish, onExit }: Props) {
  const [extra, setExtra] = useState<Supplement>();
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let live = true;
    loadSupplement(controller.signal)
      .then((data) => {
        if (live) setExtra(data);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      live = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);
  const [results, setResults] = useState<Result[]>([]);
  const [voices] = useState(makeVoices);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const step = results.length;
  const [section, title, normal, fast] = stages[step];
  const seconds = accelerated ? fast : normal;
  const started = useRef(0);
  const submitted = useRef(-1);
  useEffect(() => {
    const element = root.current;
    stopSpeaking();
    return () => {
      stopSpeaking();
      if (element && document.fullscreenElement === element) void document.exitFullscreen().catch(() => {});
    };
  }, []);
  useEffect(() => {
    root.current?.scrollTo(0, 0);
  }, [step, ready]);
  const submit: Submit = (result) => {
    if (submitted.current >= step) return;
    submitted.current = step;
    const now = Date.now();
    const next = [...results, { ...result, section, title, startedAt: new Date(started.current).toISOString(),
      submittedAt: new Date(now).toISOString(), elapsedMs: now - started.current }];
    if ((section === 'Reading' || section === 'Listening') && step % 2 === 0) {
      // Local approximation. ETS does not publish its routing model.
      onRoute(section, result.possible > 0 && result.points / result.possible >= 0.6 ? 'higher' : 'standard');
    }
    if (next.length === stages.length) {
      const scores: Scores = { Reading: 0, Listening: 0, Writing: 0, Speaking: 0 };
      for (const name of Object.keys(scores) as Section[]) {
        const parts = next.filter((_, i) => stages[i][0] === name);
        scores[name] = Math.round(
          (30 * parts.reduce((n, p) => n + p.points, 0)) /
            Math.max(
              1,
              parts.reduce((n, p) => n + p.possible, 0),
            ),
        );
      }
      onFinish(scores, next);
    } else {
      setReady(false);
      setResults(next);
    }
  };
  return (
    <div
      ref={root}
      className="fixed inset-0 z-[1000] overflow-y-auto bg-slate-50 text-slate-900"
      spellCheck={false}
      onPaste={(e) => e.preventDefault()}
      onDrop={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
    >
      <header className="sticky top-0 z-10 bg-slate-900 text-white flex flex-wrap gap-4 justify-between items-center py-4 px-6">
        <h1 className="font-semibold">
          {section} <span className="text-teal-200"> / {title}</span>
        </h1>
        <div className="flex gap-5 text-sm">
          {document.fullscreenEnabled && (
            <button
              onClick={() =>
                document.fullscreenElement
                  ? void document.exitFullscreen().catch(() => {})
                  : void root.current?.requestFullscreen().catch(() => {})
              }
            >
              Toggle full screen
            </button>
          )}
          <button
            onClick={() => {
              if (window.confirm('Leave this mock test? Your unfinished attempt will be lost.')) onExit();
            }}
          >
            Exit test
          </button>
        </div>
      </header>
      <main key={step} className="mx-auto max-w-6xl p-4 md:p-8">
        {!extra ? (
          <p role="status">Preparing questions…</p>
        ) : !ready ? (
          <section className="max-w-xl mx-auto mt-12 p-8 rounded-xl shadow-sm bg-white space-y-5 leading-7">
            <p className="font-medium text-teal-700">
              {section} ·{' '}
              {seconds
                ? Math.floor(seconds / 60) + ' min ' + (seconds % 60 ? (seconds % 60) + ' sec' : '')
                : 'Timed responses'}
            </p>
            <h2 className="text-2xl font-bold">{title}</h2>
            <p>
              {section === 'Reading'
                ? 'You can flag and review answers within this module. Once you leave it, you cannot return.'
                : section === 'Listening'
                  ? 'Listen once to each recording. Questions appear after playback. You cannot go back.'
                  : section === 'Writing'
                    ? step === 4
                      ? 'Select tiles in order. Select a placed tile to remove it. You may revisit sentences until time runs out.'
                      : 'Write your response without spelling help. Your draft is submitted when time runs out.'
                    : step === 7
                      ? 'Repeat each sentence after the tone. Recording begins automatically.'
                      : bundle.speaking.context}
            </p>
            {section === 'Speaking' && (
              <p>
                Check your microphone. Each prompt plays once. Speak after the tone.{' '}
                {step === 8 &&
                  (accelerated ? 'You have 30 seconds per answer.' : 'You have 45 seconds per answer.')}
              </p>
            )}
            <button className={primary} onClick={() => { started.current = Date.now(); setReady(true); }}>
              Begin {title}
            </button>
          </section>
        ) : section === 'Speaking' ? (
          <Speaking
            bundle={bundle}
            interview={step === 8}
            voices={voices}
            submit={submit}
            accelerated={accelerated}
          />
        ) : section === 'Writing' ? (
          <Writing bundle={{ ...bundle, extra }} task={step - 4} seconds={seconds} submit={submit} />
        ) : (
          <Objective
            bundle={{ ...bundle, extra }}
            listening={section === 'Listening'}
            second={step % 2 === 1}
            voices={voices}
            seconds={seconds}
            submit={submit}
          />
        )}
      </main>
    </div>
  );
}
