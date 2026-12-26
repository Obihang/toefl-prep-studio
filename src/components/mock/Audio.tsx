import { useState, useEffect, useRef } from 'react';
import {
  playRecordingBeep,
  createVoiceSession,
  type VoiceSession,
  stopSpeaking,
  pickRandomVoice,
  speakWithCloudTTS,
  calculateSentenceMatch,
} from '../../utils/audioSpeech';
import { parseDialogueLine } from '../../utils/voices';
import { evaluateLocally } from '../../utils/localEvaluator';
import { scoreListenRepeatSentence } from '../../utils/toeflScoring';
import type { ExamTaskBundle } from '../ExamEngine';
import { ListenRepeatSceneViewer } from '../tasks/scenes/ListenRepeatSceneViewer';
import { InterviewerAvatar } from '../tasks/InterviewerAvatar';
import { StepProgressBar } from '../shared/StepProgressBar';
import { primary, secondary, Clock, type Submit } from './Controls';

export function makeVoices() {
  return [pickRandomVoice('female'), pickRandomVoice('male')];
}
export type Voices = ReturnType<typeof makeVoices>;

export function Playback({
  text,
  voices,
  male,
  onDone,
}: {
  text: string;
  voices: Voices;
  male?: boolean;
  onDone: () => void;
}) {
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const latest = useRef(onDone);
  latest.current = onDone;
  const cursor = useRef(0);
  useEffect(() => {
    let cancelled = false;
    async function play() {
      const lines = text
        .split(/\n+/)
        .map(parseDialogueLine)
        .filter((line) => line.spokenText.trim());
      if (!lines.length) throw new Error('Missing audio');
      const first = lines[0].speakerName;
      while (cursor.current < lines.length) {
        const { speakerName, spokenText } = lines[cursor.current];
        const voice = voices[Number(Boolean(male) !== Boolean(speakerName && speakerName !== first))];
        let error = false;
        await speakWithCloudTTS(spokenText, voice.gender, {
          voice: voice.voiceId,
          onError: () => {
            error = true;
          },
        });
        if (cancelled) return;
        if (error) throw new Error('Playback failed');
        cursor.current++;
      }
      latest.current();
    }
    const start = setTimeout(
      () =>
        void play().catch(() => {
          if (!cancelled) setFailed(true);
        }),
      0,
    );
    return () => {
      cancelled = true;
      clearTimeout(start);
      stopSpeaking();
    };
  }, [text, retry, voices, male]);
  return (
    <div className="bg-white rounded-xl p-10 text-center space-y-4" role="status">
      {failed ? (
        <>
          <p>Audio unavailable. Check your sound settings.</p>
          <button
            className={primary}
            onClick={() => {
              setFailed(false);
              setRetry(retry + 1);
            }}
          >
            Retry audio
          </button>
        </>
      ) : (
        <p className="text-xl animate-pulse">Listen carefully…</p>
      )}
    </div>
  );
}

type Response = { transcript: string; duration: number; fillers: number };
type Phase = 'checking' | 'playing' | 'starting' | 'recording' | 'processing' | 'error';
export function Speaking({
  bundle,
  voices,
  interview,
  accelerated,
  submit,
}: {
  bundle: ExamTaskBundle;
  voices: Voices;
  interview: boolean;
  accelerated: boolean;
  submit: Submit;
}) {
  const task = bundle.speaking;
  const prompts = interview
    ? task.questions.map((q) => {
        const qMeta = q as typeof q & { spokenIntro?: string; transitionCue?: string };
        return [qMeta.spokenIntro, qMeta.transitionCue, q.question].filter(Boolean).join(' ');
      })
    : bundle.listenRepeat.sentences.map((s) => s.replace(/\|/g, ' '));
  const [responses, setResponses] = useState<Response[]>([]);
  const [phase, setPhase] = useState<Phase>('checking');
  const [level, setLevel] = useState(0);
  const [warning, setWarning] = useState('');
  const session = useRef<VoiceSession | null>(null);
  const alive = useRef(false);
  const started = useRef(0);
  const i = responses.length;
  const words = prompts[i].trim().split(/\s+/).length;
  const seconds = interview ? (accelerated ? 30 : 45) : words <= 9 ? 8 : words <= 13 ? 10 : 12;
  const male = (interview ? task.interviewerGender : bundle.listenRepeat.speakerGender) === 'male';
  useEffect(() => {
    alive.current = true;
    let cancelled = false;
    async function check() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        if (!cancelled) setPhase('playing');
      } catch {
        if (!cancelled) fail('Allow microphone access and check your input device.');
      }
    }
    const id = setTimeout(() => void check(), 0);
    return () => {
      alive.current = false;
      cancelled = true;
      clearTimeout(id);
      session.current?.abort();
      session.current = null;
    };
  }, []);
  function fail(message: string) {
    const mic = session.current;
    session.current = null;
    mic?.abort();
    setWarning(message);
    setPhase('error');
  }
  async function record() {
    setPhase('starting');
    setWarning('');
    setLevel(0);
    const mic = createVoiceSession({
      onAudioLevel: (value) => {
        if (session.current === mic) setLevel(value);
      },
      onQuietWarning: (message) => {
        if (session.current === mic) setWarning(message);
      },
      onDeviceDisconnected: (message) => {
        if (session.current === mic) fail(message);
      },
    });
    session.current = mic;
    try {
      await playRecordingBeep();
      if (session.current !== mic) return;
      await mic.start();
      if (session.current !== mic) {
        mic.abort();
        return;
      }
      started.current = Date.now();
      setPhase('recording');
    } catch {
      if (session.current === mic) fail('Could not start the microphone. Check your input device.');
    }
  }
  function advance(response: Response) {
    const all = [...responses, response];
    if (all.length < prompts.length) {
      setResponses(all);
      setWarning('');
      setPhase('playing');
      return;
    }
    if (!interview) {
      const points = all.reduce((sum, r, j) => {
        if (!r.transcript) return sum;
        const { percentage, wordStatuses } = calculateSentenceMatch(prompts[j], r.transcript);
        return sum + scoreListenRepeatSentence(percentage, wordStatuses).score5;
      }, 0);
      submit({ points, possible: all.length * 5 });
      return;
    }
    const submissionData = all.map(({ transcript, duration, fillers }, j) => ({
      question: prompts[j],
      transcript,
      studentResponse: transcript,
      fillerCount: fillers,
      wpm: transcript ? Math.round((transcript.split(/\s+/).length * 60) / duration) : 0,
    }));
    const score = all.some((r) => r.transcript)
      ? evaluateLocally(
          'speaking-interview',
          { title: task.title, context: task.context, questions: prompts },
          submissionData,
          {
            task,
            submissionData,
            wpm: submissionData.reduce((sum, r) => sum + r.wpm, 0) / all.length,
            fillerCount: all.reduce((sum, r) => sum + r.fillers, 0),
          },
        ).scaledScore
      : 0;
    submit({ points: (score / 6) * all.length, possible: 5 * all.length });
  }
  async function stop() {
    const mic = session.current;
    if (!mic) return;
    session.current = null;
    const duration = Math.max(1, (Date.now() - started.current) / 1000);
    setPhase('processing');
    try {
      const result = await mic.stop();
      if (!alive.current) return;
      if (result.error || (!result.isSilent && !result.transcript.trim())) {
        fail('Your recording could not be transcribed. Check your microphone and transcription settings.');
        return;
      }
      advance({ transcript: result.transcript.trim(), duration, fillers: result.fillerWordsCount || 0 });
    } catch {
      if (alive.current) fail('The recording could not be processed.');
    }
  }
  return (
    <section className="max-w-xl mx-auto mt-6 text-center space-y-4">
      <div className="text-left">
        <StepProgressBar
          itemLabel={interview ? 'Question' : 'Sentence'}
          currentIndex={i}
          readOnly={true}
          steps={prompts.map((_, idx) => ({ completed: idx < i }))}
        />
      </div>
      {interview ? (
        <div className="text-left">
          <InterviewerAvatar
            interviewerName={task.interviewerName}
            interviewerGender={task.interviewerGender}
            state={
              phase === 'playing'
                ? 'speaking'
                : phase === 'recording'
                ? 'listening'
                : 'idle'
            }
            questionNumber={i + 1}
            totalQuestions={prompts.length}
          />
        </div>
      ) : (
        <div className="text-left">
          <ListenRepeatSceneViewer
            sceneMetadata={(bundle.listenRepeat as { sceneMetadata?: unknown }).sceneMetadata}
            topic={bundle.listenRepeat.topic}
            title={bundle.listenRepeat.title}
            sentences={bundle.listenRepeat.sentences}
            activeIndex={i}
            isPlaying={phase === 'playing'}
            isRecording={phase === 'recording'}
            coachMode={false}
          />
        </div>
      )}
      {phase === 'playing' ? (
        <Playback key={i} text={prompts[i]} male={male} voices={voices} onDone={() => void record()} />
      ) : (
        <div className="bg-white p-8 rounded-xl space-y-6">
          {phase === 'checking' && 'Checking microphone…'}
          {phase === 'starting' && 'Get ready…'}
          {phase === 'processing' && 'Processing response…'}
          {phase === 'recording' && (
            <>
              <div className="flex items-center justify-between">
                <strong className="text-red-700">Recording</strong>
                <Clock seconds={seconds} expire={() => void stop()} />
              </div>
              <meter className="w-full h-5" aria-label="Microphone level" min={0} max={100} value={level} />
              <button className={primary} onClick={() => void stop()}>
                Finish response
              </button>
            </>
          )}
          {warning && <p role="alert">{warning}</p>}
          {phase === 'error' && (
            <div className="flex gap-4 justify-center">
              <button
                className={primary}
                onClick={() => {
                  setWarning('');
                  setPhase('playing');
                }}
              >
                Retry prompt
              </button>
              <button
                className={secondary}
                onClick={() => advance({ transcript: '', duration: seconds, fillers: 0 })}
              >
                Leave unanswered
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
