import { canonicalizeTaskType, normalizeCompleteWordsTask, validateNormalizedTask } from './taskNormalizer';
import { safeFetchJson } from './apiHelper';

export type ReviewResult = {
  status: 'pass' | 'review' | 'repair';
  reason: string;
  corrected?: any;
  providerUsed?: string;
  modelUsed?: string;
};
type Reviewer = (input: any) => Promise<any>;

export class ReviewUnavailable extends Error {}

function failureReason(e: any): string {
  if (e?.json?.code === 'invalid_output' || e instanceof SyntaxError)
    return 'incomplete or invalid AI answer';
  switch (e?.json?.code) {
    case 'model_unavailable':
      return 'review model unavailable';
    case 'empty_output':
      return 'provider returned no answer';
    case 'connection_failed':
      return 'server could not connect to provider';
    case 'provider_error':
      if (e.status === 502) return 'upstream provider error (502)';
  }
  switch (e?.status) {
    case 0:
      return 'network connection failed';
    case 400:
      return 'request rejected (400). Check the task and provider settings';
    case 401:
    case 403:
      return 'access denied (' + e.status + '). Check the key and model access';
    case 402:
      return 'billing or credits required (402)';
    case 408:
    case 504:
      return 'request timed out';
    case 429:
      return 'rate limit or quota (429). Wait and check provider usage';
    default:
      return Number.isInteger(e?.status)
        ? 'review service error (' + e.status + ')'
        : 'review request failed';
  }
}

async function requestReview(input: any, assess: (data: any) => ReviewResult): Promise<ReviewResult> {
  const { executeWithFallback } = await import('../services/geminiService');
  const failures: string[] = [];
  let limited = false;
  try {
    return await executeWithFallback(
      async (provider, _model, key, signal) => {
        try {
          const response = await safeFetchJson('/api/evaluate-response', {
            method: 'POST',
            signal,
            headers: { 'Content-Type': 'application/json', 'x-api-provider': provider, 'x-api-key': key },
            body: JSON.stringify({ taskType: 'question-review', provider, promptData: input }),
          });
          if (response.success !== true || !response.data) invalid();
          return { ...assess(response.data), providerUsed: provider, modelUsed: response.modelUsed };
        } catch (e: any) {
          limited = e?.status === 429 && !!e.json?.requestId;
          if (limited) e.stopProviderFallback = true;
          failures.push(provider + ' — ' + failureReason(e));
          throw e;
        }
      },
      'evaluator',
      32000,
    );
  } catch (e: any) {
    if (limited) throw new ReviewUnavailable('Studio request limit (429). Wait one minute before retrying.');
    if (failures.length) throw new ReviewUnavailable(failures.join('. ') + '.');
    if (e?.message === 'No API key is configured.')
      throw new ReviewUnavailable('Add a provider key in Settings.');
    throw new ReviewUnavailable('Could not start the review. Reload and check provider settings.');
  }
}

const str = (x: any) => (typeof x === 'string' ? x.trim() : '');
const list = (x: any): any[] => (Array.isArray(x) ? x : []);
const clean = (x: any) =>
  str(x)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const manual = (reason: string): ReviewResult => ({ status: 'review', reason });
const pass: ReviewResult = { status: 'pass', reason: 'Checks passed.' };
function invalid(): never {
  throw new SyntaxError('Incomplete AI review. Retry this task.');
}
function issue(r: any) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) invalid();
  if (r.issue != null && r.issue !== '' && !str(r.issue)) invalid();
  return str(r.issue).slice(0, 500);
}

export async function reviewTask(taskType: string, t: any, reviewer?: Reviewer): Promise<ReviewResult> {
  const ask = async (input: any, assess: (data: any) => ReviewResult) =>
    reviewer ? assess(await reviewer(input)) : requestReview(input, assess);
  const kind = canonicalizeTaskType(taskType);
  if (!t || typeof t !== 'object') return manual('Missing task content.');
  if (kind === 'complete-words') {
    const raw = str(t.passage) || str(t.text);
    if (
      !raw ||
      !validateNormalizedTask(kind, { ...t, text: raw, isManualDevEdit: false }) ||
      (t.text && t.passage && str(t.text).replace(/[\[\]]/g, '') !== raw.replace(/[\[\]]/g, ''))
    )
      return manual('Check the passage, blank markers and saved letters.');
    const original = raw.replace(/[\[\]]/g, '');
    return ask({ kind, mode: 'proofread', source: original }, (result) => {
      let source = original;
      if (issue(result)) return manual(issue(result));
      if (result.ok === true && result.edits == null) return pass;
      const edits = list(result.edits);
      if (!edits.length) invalid();
      if (edits.length > 3 || result.ok === true) return manual('Passage needs a manual review.');
      const reasons = [];
      for (const edit of edits) {
        const from = str(edit?.from),
          to = str(edit?.to);
        if (
          !/^[a-zA-Z]{2,35}$/.test(from) ||
          !/^[a-zA-Z]{2,35}$/.test(to) ||
          from === to ||
          Math.abs(from.length - to.length) > 4 ||
          from[0].toLowerCase() !== to[0].toLowerCase()
        )
          return manual('Review proposed spelling changes manually.');
        const pattern = new RegExp('\\b' + from + '\\b', 'g');
        if (source.match(pattern)?.length !== 1) return manual('Spelling change is ambiguous.');
        source = source.replace(pattern, to);
        reasons.push(from + ' → ' + to);
      }
      const fixed = normalizeCompleteWordsTask({
        ...t,
        text: source,
        passage: source,
        blanks: [],
        isManualDevEdit: false,
      });
      if (
        !validateNormalizedTask(kind, fixed) ||
        fixed.text.replace(/[\[\]]/g, '') !== source ||
        fixed.totalBlanks !== (raw.match(/\[+/g) || []).length
      )
        return manual('Spelling fix would change the exercise. ' + reasons.join(', '));
      const { text, passage, blanks, totalBlanks } = fixed;
      return {
        status: 'repair',
        reason: reasons.join(', '),
        corrected: { ...t, text, passage, blanks, totalBlanks },
      };
    });
  }
  if (kind === 'build-sentence') {
    const items = list(t.items);
    const rows = items.map((i) => ({
      context: str(i?.context),
      prefix: str(i?.framePrefix),
      suffix: str(i?.frameSuffix),
      tiles: list(i?.words ?? i?.scrambledWords).map(str),
    }));
    if (!rows.length || rows.some((r) => !r.context || !r.tiles.length || r.tiles.some((x) => !x)))
      return manual('Missing context or sentence tiles.');
    return ask({ kind, mode: 'sentences', rows }, (answer) => {
      if (issue(answer)) return manual(issue(answer));
      if (list(answer.solutions).length !== items.length) invalid();
      for (const [i, item] of items.entries()) {
        const normalize = (v: string) => clean(v).replace(/^speaker [ab] /, '');
        const solution = normalize(answer.solutions[i]);
        const chunks = list(item.targetChunks).map(str);
        const frame = normalize([rows[i].prefix, ...chunks, rows[i].suffix].join(' '));
        const tiles = rows[i].tiles.map(clean);
        const keys = [item.targetSentence, item.correctSentence, item.answer].map(clean).filter(Boolean);
        if (
          !solution ||
          !keys.length ||
          keys.some((k) => normalize(k) !== solution && (!chunks.length || k !== clean(chunks.join(' ')))) ||
          (chunks.length && frame !== solution) ||
          chunks.some((c) => {
            const j = tiles.indexOf(clean(c));
            if (j < 0) return true;
            tiles.splice(j, 1);
            return false;
          })
        )
          return manual(
            'Check sentence ' +
              (i + 1) +
              ' against the tiles. Suggested reading: ' +
              str(answer.solutions[i]).slice(0, 300),
          );
      }
      return pass;
    });
  }
  if (['listen-repeat', 'speaking-interview', 'write-email', 'academic-discussion'].includes(kind)) {
    const parts =
      kind === 'listen-repeat'
        ? list(t.sentences).map(str)
        : kind === 'speaking-interview'
          ? list(t.questions).map((q) => str(q?.question ?? q))
          : kind === 'write-email'
            ? [str(t.situation), str(t.recipient), ...list(t.goals).map(str)]
            : [str(t.professorPrompt), str(t.s1?.text), str(t.s2?.text)];
    if (parts.length < (kind === 'write-email' ? 3 : 1) || parts.some((p) => !p))
      return manual('Incomplete speaking or writing prompt.');
    if (kind === 'listen-repeat' && parts.some((p) => /^\s*welcome\s+to\b/i.test(p)))
      return manual('Listen & Repeat should not open with a repetitive "Welcome to..." greeting.');
    return ask({ kind, mode: 'prompt', parts }, (result) => {
      if (issue(result)) return manual(issue(result));
      return result.ok === true ? pass : invalid();
    });
  }
  const response = kind === 'listening-choose-response';
  const key = response ? 'items' : 'questions';
  const single = response && !Array.isArray(t.items);
  const rows = single ? [t] : list(t[key]);
  const passage = str(t.script || t.announcement || t.lecture || t.contentText || t.notice || t.passage || t.text);
  const questions = rows.map((q, index) => ({
    index,
    prompt: response
      ? str(q?.audioPrompt || q?.promptAudioScript || q?.script || q?.spokenPrompt || q?.prompt)
      : str(q?.q || q?.question),
    excerpt: str(q?.audioExcerpt),
    options: list(q?.options).map(str),
  }));
  if (
    (!response && !passage) ||
    !questions.length ||
    questions.some(
      (q) =>
        !q.prompt ||
        q.options.length < 2 ||
        q.options.some((o) => !o) ||
        new Set(q.options.map(clean)).size !== q.options.length,
    )
  )
    return manual('Missing source, prompt or distinct options.');
  const source = response ? questions.map((q) => q.prompt).join('\n') : passage;
  return ask({ kind, mode: 'choices', source, questions }, (result) => {
    if (issue(result)) return manual(issue(result));
    if (list(result.answers).length !== rows.length) invalid();
    const reasons: string[] = [];
    const updated = rows.slice();
    for (const [i, q] of rows.entries()) {
      const a = result.answers[i];
      const choice = a?.choice,
        quote = str(a?.quote),
        why = str(a?.reason);
      if (a?.index !== i || !Number.isInteger(choice) || choice < -1 || choice >= questions[i].options.length)
        invalid();
      if (
        choice === -1 ||
        quote.length < 3 ||
        !(response ? questions[i].prompt : source).includes(quote) ||
        !why ||
        why.length > 800
      )
        return manual('Question ' + (i + 1) + ' lacks a unique answer with supporting evidence.');
      const named = (s: string) =>
        s
          .match(/\b(?:option|choice|answer)\s+([a-z])\s+is\s+(?:the\s+)?(?:correct|best)\b/i)?.[1]
          ?.toUpperCase();
      const letter = String.fromCharCode(65 + choice);
      if (named(why) && named(why) !== letter)
        return manual('Conflicting AI explanation on question ' + (i + 1));
      if (
        (q.answer ?? q.correctAnswer) === choice &&
        (q.correctAnswer == null || q.correctAnswer === choice) &&
        ![q.why, q.explanation].some((s) => named(str(s)) && named(str(s)) !== letter)
      )
        continue;
      const fixed = { ...q };
      if ('answer' in q || !('correctAnswer' in q)) fixed.answer = choice;
      if ('correctAnswer' in q) fixed.correctAnswer = choice;
      if ('why' in q || !('explanation' in q)) fixed.why = why;
      if ('explanation' in q) fixed.explanation = why;
      updated[i] = fixed;
      reasons.push('Q' + (i + 1) + ' → ' + letter + '. ' + why + ' “' + quote.slice(0, 180) + '”');
    }
    return reasons.length
      ? {
          status: 'repair',
          reason: reasons.join('\n'),
          corrected: single ? updated[0] : { ...t, [key]: updated },
        }
      : pass;
  });
}
