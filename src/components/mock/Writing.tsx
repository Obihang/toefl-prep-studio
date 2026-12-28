import { tileSource, tileDestination } from '../../utils/tileDrag';
import { useState } from 'react';
import { normalizeBuildSentenceItem } from '../../utils/taskNormalizer';
import { evaluateLocally } from '../../utils/localEvaluator';
import { candidates, type FullBundle } from './Supplement';
import { useItemTiming, Clock, primary, secondary, columns, type Submit } from './Controls';

function shuffle(words: string[], target: string[]) {
  const tiles = [...words];
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  if (tiles.length > 1 && target.every((word, i) => word === tiles[i])) tiles.push(tiles.shift()!);
  return tiles;
}
export function Writing({
  bundle,
  task,
  seconds,
  submit,
}: {
  bundle: FullBundle;
  task: number;
  seconds: number;
  submit: Submit;
}) {
  const { buildSentence: build, writeEmail: email, writing: discussion } = bundle;
  const [items] = useState(() => {
    if (task !== 0) return [];
    const rows = [...build.items];
    for (const set of candidates(bundle, bundle.extra.build, [build], false)) {
      for (const row of set.items || []) {
        if (rows.length >= 10) break;
        if (!rows.some((r) => r.context === row.context || r.targetSentence === row.targetSentence))
          rows.push(row);
      }
    }
    return rows.map((item, i) => {
      const normalized = normalizeBuildSentenceItem(item, i, build.topic, build.title);
      return { ...normalized, tiles: shuffle(normalized.words, normalized.targetChunks) };
    });
  });
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[][]>(() => items.map(() => []));
  const [response, setResponse] = useState('');
  const item = items[index];
  const placed = answers[index];
  const dropAt = (j: number) => tileDestination(index, item.tiles.length, tile => {
    const next = placed.filter(i => i !== tile);
    next.splice(j, 0, tile);
    update(next.slice(0, item.targetChunks.length));
  });
  const update = (tiles: number[]) => setAnswers(answers.map((old, i) => (i === index ? tiles : old)));
  const timing = useItemTiming(index);
  function finish() {
    if (task === 0) {
      const verdicts = items.map((row, i) => {
        const placedWords = answers[i]
          .map((tileIdx) => row.tiles[tileIdx]?.toLowerCase().trim() || '')
          .filter(Boolean);
        const matchesPrimary = row.targetChunks.every(
          (target, j) => target.toLowerCase().trim() === placedWords[j],
        );
        if (matchesPrimary) return true;
        const altTargets = (row as typeof row & { alternativeTargets?: string[] }).alternativeTargets;
        if (Array.isArray(altTargets) && altTargets.length > 0) {
          const placedJoined = placedWords.join(' ').replace(/[.,!?]+$/g, '');
          return altTargets.some(
            (alt) => alt.toLowerCase().trim().replace(/[.,!?]+$/g, '') === placedJoined,
          );
        }
        return false;
      });
      submit({ points: verdicts.filter(Boolean).length, possible: items.length,
        items: items.map((row,i) => ({ ...row, ...timing(i), correct: verdicts[i],
          response: answers[i].map(tile => row.tiles[tile]).join(' ') || null })) });
    } else {
      const prompt = task === 1 ? email : discussion;
      const score = response.trim()
        ? evaluateLocally(task === 1 ? 'write-email' : 'academic-discussion', prompt, response, {
            task: prompt,
          }).scaledScore
        : 0;
      submit({ points: score / 6, possible: 5, items: [{ ...timing(0), prompt, response }] });
    }
  }
  return (
    <section className="space-y-6">
      <div className="flex justify-between items-center">
        <strong>
          {task === 0
            ? 'Sentence ' + (index + 1) + ' of ' + items.length
            : (response.trim().match(/\S+/g)?.length || 0) + ' words'}
        </strong>
        <Clock seconds={seconds} expire={finish} />
      </div>
      <div className="rounded-xl bg-white p-6 border border-slate-200">
        {task === 0 ? (
          <div className="space-y-6">
            <p className="text-lg font-semibold">{item.context}</p>
            <div className="flex flex-wrap gap-2 items-baseline">
              {item.framePrefix}
              {item.targetChunks.map((_, j) =>
                placed[j] === undefined ? (
                  <span key={j} {...dropAt(j)} className="inline-block h-10 w-16 border-b border-slate-600" />
                ) : (
                  <button
                    className={secondary}
                    key={j}
                    {...tileSource(index, placed[j])} {...dropAt(j)}
                    onClick={() => update(placed.filter((_, k) => j !== k))}
                  >
                    {item.tiles[placed[j]]}
                  </button>
                ),
              )}
              {item.frameSuffix || '.'}
            </div>
            <div className="flex flex-wrap gap-2 border-t pt-5 border-slate-200">
              {item.tiles.map((tile, i) => (
                <button
                  className={secondary}
                  disabled={placed.includes(i) || placed.length === item.targetChunks.length}
                  key={i}
                  {...tileSource(index, i)}
                  onClick={() => update([...placed, i])}
                >
                  {tile}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={columns}>
            {task === 1 ? (
              <div className="space-y-4">
                <p>{email.situation}</p>
                <p>Write an email to {email.recipient}.</p>
                <ul className="list-disc pl-5">
                  {email.goals.map((goal, i) => (
                    <li key={i}>{goal}</li>
                  ))}
                </ul>
                <p className="text-xs text-slate-600">
                  Target length: ~80–120 words. Address all three objectives clearly.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p>
                  <strong>{discussion.professorName}</strong> {discussion.professorPrompt}
                </p>
                {[discussion.s1, discussion.s2].map((student, i) => (
                  <p key={i} className="bg-slate-50 p-4 rounded">
                    <strong>{student.name}</strong> {student.text}
                  </p>
                ))}
                <p>{discussion.question}</p>
                <p>
                  Contribute to the discussion in your own words. An effective response will contain at least
                  100 words.
                </p>
              </div>
            )}
            <textarea
              value={response}
              aria-label="Your response"
              placeholder="Write your response here"
              onChange={(e) => setResponse(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="w-full min-h-96 rounded-lg border border-slate-400 p-4"
            />
          </div>
        )}
      </div>
      <footer className="flex gap-4 justify-end">
        {task === 0 && (
          <button className={secondary} disabled={!index} onClick={() => setIndex(index - 1)}>
            Back
          </button>
        )}
        {index < items.length - 1 ? (
          <button className={primary} onClick={() => setIndex(index + 1)}>
            Next
          </button>
        ) : (
          <button
            className={primary}
            onClick={() => {
              if (window.confirm('Submit this task? You cannot return.')) finish();
            }}
          >
            Submit task
          </button>
        )}
      </footer>
    </section>
  );
}
