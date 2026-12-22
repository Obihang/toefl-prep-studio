/**
 * Run from repo root: npx tsx scripts/audit-questions.ts [backup.json]
 * Optional --blind outputs JSONL for independent multiple-choice review without keys.
 * Default output is JSON. Exit 1 for structural errors, 2 for invalid input.
 * This script never connects to a backend or writes to a question bank.
 */
import fs from 'node:fs';
import path from 'node:path';
import { CURATED_MOCK_EXAM_SETS } from '../src/utils/mockExamSetsBank';
import {
  normalizeTaskData,
  normalizeCompleteWordsTask,
  canonicalizeTaskType,
} from '../src/utils/taskNormalizer';

type ReviewRow = {
  question: { id: string; context: string; excerpt?: string; prompt: string; options: string[] };
  key: number;
};
const rowsForReview: ReviewRow[] = [];
const args = process.argv.slice(2);
const blind = args.includes('--blind');
const input = args.filter((x) => x !== '--blind');
const read = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const dictionary = new Set<string>();
for (const file of ['/usr/share/dict/american-english', '/usr/share/dict/british-english']) {
  if (fs.existsSync(file))
    for (const word of fs.readFileSync(file, 'utf8').split(/\r?\n/)) dictionary.add(word.toLowerCase());
}
const letters = new Set<string>();
function known(word: string) {
  const c = word[0];
  if (!letters.has(c)) {
    const file = path.resolve(__dirname, '../public/dict', c + '.json');
    if (fs.existsSync(file)) for (const key of Object.keys(read(file))) dictionary.add(key);
    letters.add(c);
  }
  return dictionary.has(word);
}
const clean = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const plain = (s: string) => s.replace(/[\[\]]/g, '');
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const counts = { tasks: 0, mcq: 0, blanks: 0, sentences: 0 };
const issues: { severity: string; id: string; detail: string }[] = [];
const flag = (id: string, detail: string, severity = 'error') => issues.push({ severity, id, detail });
const review = (id: string, detail: string) => flag(id, detail, 'review');
const types: Record<string, string> = {
  completeWords: 'complete-words',
  dailyLife: 'daily-life',
  readingPassage: 'reading-academic',
  chooseResponse: 'listening-choose-response',
  conversation: 'listening-dialogue',
  announcement: 'listening-announcement',
  academicTalk: 'listening-academic-talk',
  buildSentence: 'build-sentence',
  writeEmail: 'write-email',
  academicDiscussion: 'academic-discussion',
  listenRepeat: 'listen-repeat',
  speakingInterview: 'speaking-interview',
};
function words(id: string, t: any) {
  const raw = String(t.passage || t.text || '');
  if (!raw.trim()) {
    flag(id, 'Missing passage');
    return;
  }
  if (/[\[\]]/.test(raw.replace(/\[+[a-z’'-]+\]+/gi, ''))) flag(id, 'Malformed blank markers');
  const saved = [...raw.matchAll(/([a-z’'-]*)\[+([^\]]+)\]+/gi)];
  if (saved.length && list(t.blanks).length) {
    if (saved.length !== t.blanks.length) review(id, 'Stored blank count differs from passage');
    saved.forEach(([, prefix, suffix], i) => {
      const b = t.blanks[i];
      if (
        b &&
        ((b.answer != null && clean(b.answer) !== clean(suffix)) ||
          (b.prefix != null && clean(b.prefix) !== clean(prefix)) ||
          (b.fullWord != null && clean(b.fullWord) !== clean(prefix + suffix)))
      )
        review(id, 'Stored key differs from passage at blank ' + (i + 1));
    });
  }
  const prepared = normalizeTaskData(structuredClone(t), 'complete-words');
  const shown = normalizeCompleteWordsTask(prepared).text;
  const blanks = [...shown.matchAll(/\[+([^\]]+)\]+/g)];
  counts.blanks += blanks.length;
  if (!blanks.length) flag(id, 'No answerable blanks');
  if (t.totalBlanks != null && Number(t.totalBlanks) !== blanks.length)
    review(id, 'Declared ' + t.totalBlanks + ' blanks, displayed ' + blanks.length);
  if (!saved.length) review(id, 'No bracketed blanks in source');
  const original = plain(raw),
    filled = plain(shown);
  if (clean(original) !== clean(filled))
    review(id, 'Words changed during preparation. Compare ' + original + ' → ' + filled);
  const seen = new Set<string>();
  for (const [stage, text] of [
    ['display', shown],
    ['source', raw],
  ]) {
    for (const [token] of text.matchAll(/[a-z\[\]]+/gi)) {
      const word = plain(token).toLowerCase();
      if (word.length < 4 || seen.has(word) || known(word)) continue;
      seen.add(word);
      review(
        id,
        stage +
          ' ' +
          (token.includes('[') ? 'completed blank' : 'fixed text') +
          ' — check spelling of ' +
          token,
      );
    }
  }
}
function audit(type: string, raw: any, where: string) {
  const t = raw?.content ?? raw?.data ?? raw;
  const id = where + '/' + (raw?.id || t?.title || type);
  counts.tasks++;
  if (!t || typeof t !== 'object') {
    flag(id, 'Missing task');
    return;
  }
  const kind = canonicalizeTaskType(type);
  if (kind === 'complete-words') {
    words(id, t);
    return;
  }
  if (kind === 'build-sentence') {
    if (!list(t.items).length) flag(id, 'Missing sentence items');
    list(t.items).forEach((item, i) => {
      counts.sentences++;
      const ref = id + ' #' + (i + 1);
      const tiles = list(item.words ?? item.scrambledWords).map(clean);
      const target = list(item.targetChunks);
      if (!target.length) {
        review(ref, 'Missing explicit target chunks');
        return;
      }
      for (const chunk of target) {
        const index = tiles.indexOf(clean(chunk));
        if (index === -1) flag(ref, 'Missing required tile ' + chunk);
        else tiles.splice(index, 1);
      }
      const assembled = [item.framePrefix, ...target, item.frameSuffix].filter(Boolean).join(' ');
      for (const key of new Set([item.answer, item.targetSentence, item.correctSentence].filter(Boolean))) {
        const sentence = clean(assembled).replace(/^speaker [ab] /, '');
        if (![clean(target.join(' ')), sentence, clean(assembled)].includes(clean(key)))
          review(ref, 'Tiles give ' + assembled + ' but key says ' + key);
      }
    });
    return;
  }
  if (kind === 'listen-repeat' || kind === 'speaking-interview') {
    const values =
      kind === 'listen-repeat' ? list(t.sentences) : list(t.questions).map((q) => q?.question ?? q);
    if (!values.length || values.some((x) => typeof x !== 'string' || !x.trim()))
      flag(id, 'Missing spoken prompt');
    return;
  }
  if (kind === 'write-email' || kind === 'academic-discussion') {
    const fields =
      kind === 'write-email'
        ? [t.situation, t.recipient, ...list(t.goals)]
        : [t.professorPrompt, t.s1?.text, t.s2?.text];
    if (fields.some((x) => !String(x ?? '').trim()) || fields.length < 3)
      flag(id, 'Incomplete writing prompt');
    return;
  }
  const response = kind === 'listening-choose-response';
  const questions: any[] = response ? (list(t.items).length ? t.items : [t]) : list(t.questions);
  if (!questions.length) flag(id, 'Missing questions for ' + type);
  questions.forEach((q, i) => {
    const ref = id + ' #' + (i + 1);
    counts.mcq++;
    const context = String(
      response
        ? q.audioPrompt || q.promptAudioScript || q.script || q.spokenPrompt || q.prompt || ''
        : t.script || t.announcement || t.lecture || t.contentText || t.notice || t.passage || t.text || '',
    );
    const prompt = response ? 'Choose the best response.' : q.q || q.question;
    const options = list(q.options),
      answer = q.answer ?? q.correctAnswer;
    if (!context.trim() || !prompt) flag(ref, 'Missing source or question');
    if (options.length < 2 || options.some((x) => typeof x !== 'string' || !x.trim()))
      flag(ref, 'Missing or empty options');
    if (new Set(options.map(clean)).size !== options.length)
      review(ref, 'Options identical after punctuation and case normalization');
    if (!Number.isInteger(answer) || answer < 0 || answer >= options.length)
      flag(ref, 'Invalid zero-based key ' + answer);
    if (q.answer != null && q.correctAnswer != null && q.answer !== q.correctAnswer)
      review(ref, 'Two answer fields disagree');
    const why = String(q.why || q.explanation || '');
    const explicit = why.match(/\b(?:option|choice|answer)\s+([A-D])\s+is\s+(?:the\s+)?(?:correct|best)\b/i);
    if (explicit && explicit[1].toUpperCase().charCodeAt(0) - 65 !== answer)
      review(ref, 'Explanation names a different choice');
    const question = {
      id: ref,
      context,
      excerpt: typeof q.audioExcerpt === 'string' ? q.audioExcerpt : undefined,
      prompt,
      options,
    };
    rowsForReview.push({ question, key: answer });
    if (blind) console.log(JSON.stringify(question));
  });
}
function mocks(sets: any[]) {
  for (const set of sets) {
    if (!set?.modules) {
      flag(set?.id || 'mock', 'Missing modules');
      continue;
    }
    for (const [stage, tasks] of Object.entries(set.modules)) {
      for (const [name, t] of Object.entries(tasks as object))
        audit(types[name] ?? name, t, set.id + '/' + stage);
    }
  }
}
function main(input: string[], collecting = false) {
  if (input.length > 1 || input[0]?.startsWith('-'))
    throw Error('Expected one optional JSON backup and/or --blind');
  if (input.length) {
    const data = read(input[0]);
    for (const bank of ['examBank', 'coachBank']) {
      for (const [type, rows] of Object.entries(data[bank] ?? {})) {
        if (!Array.isArray(rows)) throw Error('Invalid bank ' + bank + '/' + type);
        rows.forEach((row, i) => audit(type, row, bank + '/' + type + '/' + (i + 1)));
      }
    }
    mocks(list(data.mockExamSets));
  } else {
    const dir = path.resolve(__dirname, '../public/question-bank');
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      read(path.join(dir, file)).forEach((t: any, i: number) =>
        audit(file.slice(0, -5), t, file + '/' + (i + 1)),
      );
    }
    mocks(CURATED_MOCK_EXAM_SETS);
  }
  if (!counts.tasks) throw Error('No tasks found. Use a Dev Admin database backup.');
  const errors = issues.filter((x) => x.severity === 'error').length;
  if (collecting) {
    if (errors) throw Error('Fix structural errors before reviewing answers');
    return;
  }
  if (!blind)
    console.log(JSON.stringify({ counts, errors, review: issues.length - errors, issues }, null, 2));
  if (errors) process.exitCode = 1;
}
export function collectQuestions(file: string) {
  rowsForReview.length = 0;
  issues.length = 0;
  Object.assign(counts, { tasks: 0, mcq: 0, blanks: 0, sentences: 0 });
  main([file], true);
  return [...rowsForReview];
}
if (require.main === module)
  try {
    main(input);
  } catch (e) {
    console.error(e);
    process.exitCode = 2;
  }
