import { sameMaterial } from '../../utils/sameMaterial';
import { useState, useRef, useEffect } from 'react';
import { candidates, type FullBundle } from './Supplement';
import { normalizeCompleteWordsTask, normalizeListeningChooseResponseTask } from '../../utils/taskNormalizer';
import { isAcceptedCTestAnswer } from '../tasks/CompleteWordsView';
import { useItemTiming, Clock, primary, secondary, columns, type Submit } from './Controls';
import { Playback, type Voices } from './Audio';

type Page = {
  title: string;
  passage?: string;
  parts?: string[];
  question?: string;
  options?: string[];
  answer?: number;
  audio?: string;
  excerpt?: string;
  male?: boolean;
};
type Question = { q: string; options: string[]; answer: number; audioExcerpt?: string };
function pages(b: FullBundle, listening: boolean, second: boolean): Page[] {
  if (!listening) {
    const daily = second ? b.dailyLifeMod2 : b.dailyLifeMod1;
    const reading = second ? b.readingMod2 : b.readingMod1;
    const words = normalizeCompleteWordsTask(second ? b.completeWordsMod2 : b.completeWordsMod1);
    const parts = words.text.split(/\[+([^\]]+)\]+/);
    const passage = (title: string, text: string, questions: Question[]) =>
      questions.map((q) => ({ title, passage: text, question: q.q, options: q.options, answer: q.answer }));
    const base: Page[] = [
      { title: 'Complete the Words', parts },
      ...passage(
        daily.title,
        daily.contentText || daily.text || daily.notice || daily.passage || '',
        daily.questions,
      ),
      ...passage(reading.title, reading.passage, reading.questions),
    ];
    const dailyExtra = candidates(b, b.extra.daily, [b.dailyLifeMod1, b.dailyLifeMod2], second).flatMap((t) =>
      passage(t.title, t.contentText || t.text || t.notice || t.passage || '', t.questions),
    );
    const academicExtra = candidates(b, b.extra.academic, [b.readingMod1, b.readingMod2], second).flatMap(
      (t) => passage(t.title, t.passage, t.questions),
    );
    const needed = Math.max(0, 25 - Math.floor(parts.length / 2) - base.length + 1);
    const extras = [...academicExtra.slice(0, 5), ...dailyExtra, ...academicExtra.slice(5)];
    return base.concat(extras.slice(0, needed));
  }
  const choice: FullBundle['chooseResponseMod1'] = normalizeListeningChooseResponseTask(
    second ? b.chooseResponseMod2 : b.chooseResponseMod1,
  );
  const dialogue = second ? b.listeningMod2 : b.listeningMod1;
  const notice = second ? b.announcementMod2 : b.announcementMod1;
  const readings = [b.readingMod1, b.readingMod2, ...b.extra.academic];
  const talks = candidates(b, b.extra.talk, [b.academicTalkMod1, b.academicTalkMod2], second)
    .filter(t => !readings.some(r => sameMaterial(r, t)));
  const primaryTalk = second ? b.academicTalkMod2 : b.academicTalkMod1;
  const talk = readings.some(r => sameMaterial(r, primaryTalk)) ? talks.shift() ?? primaryTalk : primaryTalk;
  const group = (title: string, script: string, questions: Question[]) =>
    questions.map((q, i) => ({
      title,
      audio: i === 0 ? script : undefined,
      excerpt: q.audioExcerpt,
      question: q.q,
      options: q.options,
      answer: q.answer,
    }));
  const choices = (choice: FullBundle['chooseResponseMod1']) =>
    (choice.items?.length ? choice.items : [choice]).map((item) => ({
      title: 'Choose a Response',
      question: 'Choose the best response.',
      audio:
        item.audioPrompt || item.promptAudioScript || item.script || item.spokenPrompt || item.prompt || '',
      male: item.speakerGender === 'male',
      options: item.options,
      answer: item.answer ?? item.correctAnswer,
    }));
  const base = [
    ...choices(choice),
    ...group('Conversation', dialogue.script, dialogue.questions),
    ...group('Announcement', notice.script || notice.announcement || notice.text || '', notice.questions),
    ...group('Academic Talk', talk.script || talk.lecture || talk.text || '', talk.questions),
  ];
  const needed = Math.max(0, (second ? 23 : 24) - base.length);
  const notices = candidates(b, b.extra.announcement, [b.announcementMod1, b.announcementMod2], second);

  const clips = [
    ...notices
      .slice(0, 1)
      .flatMap((t) => group('Announcement', t.script || t.announcement || t.text || '', t.questions)),
    ...talks
      .slice(0, 1)
      .flatMap((t) => group('Academic Talk', t.script || t.lecture || t.text || '', t.questions)),
  ].slice(0, needed);
  const seen = new Set(
    [...choices(b.chooseResponseMod1), ...choices(b.chooseResponseMod2)].map((p) => p.audio),
  );
  const exchanges = candidates(b, b.extra.response, [b.chooseResponseMod1, b.chooseResponseMod2], second)
    .flatMap(choices)
     .filter(p => {
      if (!p.audio || seen.has(p.audio)) return false;
      seen.add(p.audio);
      return true;
    })
    .slice(0, needed - clips.length);
  return [...exchanges, ...base, ...clips];
}

function Passage({ text }: { text: string }) {
  const node = useRef<HTMLParagraphElement>(null);
  const [lines, setLines] = useState(0);
  useEffect(() => {
    const el = node.current!;
    const observer = new ResizeObserver(() => setLines(Math.round(el.offsetHeight / 28)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="relative pl-10 md:max-h-[60vh] overflow-y-auto">
      <div aria-hidden className="absolute left-0 top-0 text-xs text-slate-500 font-mono">
        {Array.from({ length: lines }, (_, i) => (
          <div className="h-7 leading-7" key={i}>
            {i === 0 || (i + 1) % 5 === 0 ? i + 1 : ''}
          </div>
        ))}
      </div>
      <p ref={node} className="whitespace-pre-line leading-7">
        {text}
      </p>
    </div>
  );
}

export function Objective({
  bundle,
  listening,
  second,
  voices,
  seconds,
  submit,
}: {
  bundle: FullBundle;
  listening: boolean;
  second: boolean;
  voices: Voices;
  seconds: number;
  submit: Submit;
}) {
  const [items] = useState(() => pages(bundle, listening, second));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [words, setWords] = useState<Record<number, string>>({});
  const [flags, setFlags] = useState<Record<number, boolean>>({});
  const [review, setReview] = useState(false);
  const [heard, setHeard] = useState(-1);
  const current = items[index];
  const pending = heard !== index && (current.audio !== undefined || !!current.excerpt);
  const blanks = items[0].parts?.filter((_, i) => i % 2 === 1) ?? [];
  const count = (i: number) => (items[i].parts ? blanks.length : 1);
  const answered = (i: number) =>
    items[i].parts ? blanks.filter((_, j) => words[j]?.trim()).length : Number(answers[i] !== undefined);
  const total = items.reduce((sum, _, i) => sum + count(i), 0);
  const remaining = total - items.reduce((sum, _, i) => sum + answered(i), 0);
  const timing = useItemTiming(review ? -1 : index);
  function finish() {
    const points = items.reduce((sum, item, i) => {
      if (!item.parts) return sum + Number(answers[i] !== undefined && answers[i] === item.answer);
      const parts = item.parts;
      return (
        sum +
        blanks.filter((solution, j) =>
          isAcceptedCTestAnswer(parts[j * 2].match(/[a-z'’-]+$/i)?.[0] || '', words[j] || '', solution),
        ).length
      );
    }, 0);
    submit({ points, possible: total, items: items.map((item,i) => ({
      ...item, ...timing(i),
      response: item.parts ? blanks.map((solution,j) => ({
        response: words[j] || null, expected: solution,
        correct: isAcceptedCTestAnswer(item.parts![j*2].match(/[a-z'’-]+$/i)?.[0] || '', words[j] || '', solution)
      })) : item.options?.[answers[i]] ?? null,
      expected: item.options?.[item.answer ?? -1],
      correct: item.parts ? undefined : answers[i] !== undefined && answers[i] === item.answer
    })) });
  }
  const go = (i: number) => {
    setReview(false);
    setIndex(i);
  };
  const last = index === items.length - 1;
  const end = () => {
    if (window.confirm('Submit this module? ' + remaining + ' unanswered. You cannot return.')) finish();
  };
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <strong className="mr-auto">
          {review ? 'Review this module' : current.title + ' · ' + (index + 1) + ' of ' + items.length}
        </strong>
        {!listening && !review && (
          <>
            <button
              className={secondary}
              aria-pressed={!!flags[index]}
              onClick={() => setFlags({ ...flags, [index]: !flags[index] })}
            >
              {flags[index] ? '⚑ Flagged' : 'Flag'}
            </button>
            <button className={secondary} onClick={() => setReview(true)}>
              Review
            </button>
          </>
        )}
        <Clock seconds={seconds} expire={finish} />
      </div>
      {review ? (
        <div className="space-y-2">
          <p>
            {remaining} of {total} unanswered
          </p>
          {items.map((p, i) => (
            <button
              key={i}
              className={secondary + ' flex w-full gap-4 justify-between text-left'}
              onClick={() => go(i)}
            >
              <span>
                {i + 1}. {p.title} {flags[i] ? '⚑ Flagged' : ''}
              </span>
              <span className={answered(i) === count(i) ? 'text-teal-700' : 'text-amber-800'}>
                {answered(i)} / {count(i)}
              </span>
            </button>
          ))}
        </div>
      ) : pending ? (
        <Playback
          key={index}
          voices={voices}
          text={[current.audio, current.excerpt].filter(Boolean).join('\n')}
          male={current.male}
          onDone={() => setHeard(index)}
        />
      ) : (
        <div key={index} className="rounded-xl border border-slate-200 bg-white p-6">
          {current.parts ? (
            <>
              <h2 className="font-bold mb-4">Fill in the missing letters.</h2>
              <p className="leading-10 whitespace-pre-line">
                {current.parts.map((part, i) =>
                  i % 2 === 0 ? (
                    part
                  ) : (
                    <input
                      aria-label={'Blank ' + (i + 1) / 2}
                      className="border-b-2 border-teal-700 bg-teal-50 font-mono leading-6"
                      autoComplete="off"
                      autoCapitalize="none"
                      key={i}
                      maxLength={part.length}
                      style={{ width: part.length + 0.5 + 'ch' }}
                      placeholder={'_'.repeat(part.length)}
                      value={words[(i - 1) / 2] || ''}
                      onChange={(e) => setWords({ ...words, [(i - 1) / 2]: e.target.value })}
                    />
                  ),
                )}
              </p>
            </>
          ) : (
            <div className={current.passage ? columns : 'max-w-2xl mx-auto'}>
              {current.passage && <Passage text={current.passage} />}
              <fieldset className="space-y-3">
                <legend className="font-semibold mb-4">{current.question}</legend>
                {current.options?.map((option, i) => (
                  <label
                    key={i}
                    className={
                      'flex items-baseline gap-3 rounded-lg border p-3 cursor-pointer ' +
                      (answers[index] === i ? 'bg-teal-50 border-teal-700' : 'border-slate-200')
                    }
                  >
                    <input
                      type="radio"
                      name="answer"
                      checked={answers[index] === i}
                      onChange={() => setAnswers({ ...answers, [index]: i })}
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
            </div>
          )}
        </div>
      )}
      {!pending && (
        <footer className="flex gap-4 justify-end">
          {!listening && (
            <button
              className={secondary}
              disabled={!review && index === 0}
              onClick={() => go(review ? index : index - 1)}
            >
              Back
            </button>
          )}
          {review ? (
            <button className={primary} onClick={end}>
              Submit module
            </button>
          ) : (
            <button
              className={primary}
              onClick={() => {
                if (
                  listening &&
                  answers[index] === undefined &&
                  !window.confirm('Leave this question unanswered? You cannot return.')
                )
                  return;
                if (!last) go(index + 1);
                else if (listening) finish();
                else setReview(true);
              }}
            >
              {last ? (listening ? 'Submit module' : 'Review module') : 'Next'}
            </button>
          )}
        </footer>
      )}
    </section>
  );
}
