import { useEffect, useRef, useState } from 'react';
import { getCurrentUserId } from '../../utils/scoreTracker';
import { advance, missedParts, readAttempts, targetFor, upcoming, type MemoryAttempt } from '../../utils/memoryTrainer';
import { calculateSentenceMatch, createVoiceSession, speakWithCloudTTS, stopSpeaking, type VoiceSession } from '../../utils/audioSpeech';

const lengths = Array.from({ length: 13 }, (_, i) => i + 6);
const button = 'rounded-lg border border-teal-700 px-4 py-2 font-semibold disabled:opacity-50';
const primary = button + ' bg-teal-700 text-white';

export function MemoryTrainer({ onExit }: { onExit: () => void }) {
  const key = 'toefl_memory_' + getCurrentUserId();
  const [rows, setRows] = useState(() => readAttempts(key));
  const [level, setLevel] = useState(() => {
    try { return lengths.find(n => n === Number(localStorage.getItem(key + '_level'))) ?? 10; }
    catch { return 10; }
  });
  const [{ drill, due }, setQuestion] = useState(() => upcoming(rows, level));
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<MemoryAttempt>();
  const [retry, setRetry] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [unsaved, setUnsaved] = useState(false);
  const mic = useRef<VoiceSession | null>(null);
  const target = targetFor(drill.length);
  const busy = !!status;
  useEffect(() => () => {
    mic.current?.abort();
    mic.current = null;
    stopSpeaking();
  }, []);

  function choose(n: number, review: boolean) {
    setLevel(n);
    try { localStorage.setItem(key + '_level', String(n)); } catch { setUnsaved(true); }
    setQuestion(upcoming(rows, n, review));
    setResult(undefined);
    setRetry(false);
    setAnswer('');
    setError('');
  }

  function play(text: string) {
    setError('');
    setStatus('Playing…');
    const failed = () => { setError('Audio unavailable. Try playing again.'); setStatus(''); };
    speakWithCloudTTS(text, 'female', { rate: 1, onEnd: () => setStatus(''), onError: failed }).catch(failed);
  }

  async function record() {
    setError('');
    try {
      if (mic.current) {
        setStatus('Transcribing…');
        const session = mic.current;
        const { transcript } = await session.stop();
        if (session !== mic.current) return;
        mic.current = null;
        setStatus('');
        if (transcript.trim()) setAnswer(transcript);
        else setError('No transcript. Record again or type what you said.');
        return;
      }
      setStatus('Starting microphone…');
      const session = createVoiceSession({ onStatusChange: (state) => {
        if (state === 'error' && mic.current === session) {
          mic.current = null;
          session.abort();
          setStatus('');
          setError('Recording failed. Try again or type what you said.');
        }
      } });
      mic.current = session;
      await session.start();
      if (mic.current === session) setStatus('Recording');
      else session.abort();
    } catch {
      mic.current?.abort();
      mic.current = null;
      setStatus('');
      setError('Microphone unavailable. You can type your answer.');
    }
  }

  function check() {
    const { percentage, wordStatuses } = calculateSentenceMatch(drill.text, answer);
    const row: MemoryAttempt = {
      at: new Date().toISOString(), text: drill.text, length: drill.length, response: answer.trim(),
      first: !retry, percentage, target, missed: missedParts(wordStatuses),
      extras: wordStatuses.filter(w => w.status === 'extra').map(w => w.word)
    };
    const updated = [...(unsaved ? rows : readAttempts(key)), row];
    const next = row.first && drill.length === level ? advance(updated, level) : level;
    setLevel(next);
    setRows(updated);
    setResult(row);
    setError('');
    try {
      localStorage.setItem(key, JSON.stringify(updated));
      localStorage.setItem(key + '_level', String(next));
      setUnsaved(false);
    } catch { setUnsaved(true); }
  }

  return <section className="space-y-5 rounded-2xl border border-teal-300 p-5">
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="mr-auto text-xl font-bold">Listen &amp; Repeat · Memory Trainer</h2>
      <label>Practice length <select className="rounded-lg border p-2" disabled={busy} value={level}
        onChange={e => choose(Number(e.target.value), false)}>
        {lengths.map(n => <option key={n} value={n}>{n} words</option>)}
      </select></label>
      <button className={button} onClick={onExit}>Back to Coach</button>
    </div>
    <div className="space-y-4 rounded-xl bg-teal-50 p-5 text-slate-900">
      <p className="font-bold">{due ? 'Review from an earlier day' : retry ? 'Retry' : 'Practice'} · {drill.length} words · Target {target}%</p>
      {!result ? <>
        <p>Listen once. Follow the rhythm and say the whole sentence aloud. Correct any transcription errors before checking.</p>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy} className={primary} onClick={() => play(drill.text)}>Hear sentence</button>
          <button disabled={busy && status !== 'Recording'} className={button} onClick={record}>{status === 'Recording' ? 'Stop recording' : 'Record answer'}</button>
        </div>
        <textarea className="w-full rounded-lg border bg-white p-3" aria-label="Your repetition" placeholder="Your transcript or typed answer"
          disabled={busy} value={answer} onChange={e => setAnswer(e.target.value)} />
        <button disabled={busy || !answer.trim()} className={primary} onClick={check}>Check answer</button>
      </> : <>
        <p className="font-bold" role="status">{result.percentage}% word match · {result.percentage >= target ? 'Target reached' : 'Practice again tomorrow'}</p>
        <p>Original · {drill.text}</p>
        <p>You said · {result.response}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(result.missed).map(([part, words]) => <div key={part} className="rounded-lg bg-white p-3">
            <strong>{part}</strong><p>{words.length ? 'Missed ' + words.join(' ') : 'No missing words'}</p>
          </div>)}
        </div>
        {result.extras.length > 0 && <p>Extra words · {result.extras.join(' ')}</p>}
        <h3 className="font-bold">Build backward</h3>
        <p>Play each line and repeat it before moving on. Keep the ending intact as you add the earlier words.</p>
        {drill.steps.map((step, i) => <button key={step} disabled={busy} className={button + ' block text-left'} onClick={() => play(step)}>▶ {i + 1} · {step}</button>)}
        <div className="flex flex-wrap gap-3">
          <button disabled={busy} className={button} onClick={() => { setAnswer(''); setRetry(true); setResult(undefined); }}>Retry without text</button>
          <button disabled={busy} className={primary} onClick={() => choose(level, true)}>Next sentence</button>
        </div>
      </>}
      <p aria-live="polite">{status || error}</p>
    </div>
    {unsaved && <p role="alert">Browser storage unavailable. Progress may be lost when you leave.</p>}
    <h3 className="font-bold">First attempts by length</h3>
    <p className="text-sm">Reach the target on four of the last five first attempts to move up. Missed targets return on a later day. Retries are saved separately.</p>
    <div className="flex flex-wrap gap-3">
      {lengths.map(n => {
        const group = rows.filter(r => r.first && r.length === n);
        return group.length ? <div key={n} className="rounded-lg border p-3">{n} words · {Math.round(group.reduce((sum,r) => sum+r.percentage,0)/group.length)}% average · {group.length} attempts</div> : null;
      })}
    </div>
    <p className="text-sm">Saved in this browser. Download attempts from Score History → Daily progress.</p>
  </section>;
}
