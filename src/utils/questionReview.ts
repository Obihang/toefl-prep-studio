import type { PracticeRecord } from './scoreTracker';

export type ReviewAttempt = Omit<PracticeRecord, 'id' | 'date'> & { date?: string };

interface Evaluation {
  isLocalEvaluation?: boolean;
  performanceLevel?: string;
  rawRubricScore?: number;
  bandScore?: number;
  criteria?: {name: string; displayScore?: string; score?: number; feedback?: string; comment?: string}[];
  bulletAnalysis?: {status?: string; addressed?: boolean; feedback?: string}[];
  topFixes?: string[];
  improvements?: string[];
  questionScores?: number[];
}

export function gradingDetails(data: Evaluation) {
  const raw = data.rawRubricScore ?? data.bandScore;
  const fixes = data.topFixes?.length ? data.topFixes : data.improvements;
  const notes = [
    [data.isLocalEvaluation ? 'Local practice estimate' : 'AI practice estimate', data.performanceLevel].filter(Boolean).join(' · '),
    ...(Array.isArray(data.criteria) ? data.criteria.map(c =>
      [c.name, c.displayScore || (c.score != null ? c.score + '/5' : ''), c.feedback || c.comment].filter(Boolean).join(' — ')) : []),
    ...(Array.isArray(data.bulletAnalysis) ? data.bulletAnalysis.map((b, i) =>
      ['Objective ' + (i + 1), b.status || (b.addressed ? 'met' : 'needs work'), b.feedback].filter(Boolean).join(' — ')) : []),
    ...(Array.isArray(data.questionScores) ? data.questionScores.map((score, i) => 'Q' + (i + 1) + ' — ' + score + '/5') : []),
    ...(Array.isArray(fixes) ? fixes.map(f => 'Suggestion — ' + f) : []),
  ];
  return {
    ...(typeof raw === 'number' ? {rawScore: raw, rawMaxScore: 5} : {}),
    gradingNotes: notes.join('\n'),
  };
}

export function questionReview(r: ReviewAttempt, index?: number) {
  const parts: string[] = [];
  function add(title: string, value?: string) {
    if (value?.trim()) parts.push(title + '\n' + value.trim());
  }
  const date = r.submittedAt || r.date;
  const time = Math.round(r.timeSpentSeconds);
  parts.push(['TOEFL Prep Studio', r.section, r.taskType, r.taskTitle].join(' · '));
  parts.push([date, time > 0 && Math.floor(time / 60) + 'm ' + time % 60 + 's', r.wordCount != null && r.wordCount + ' words'].filter(Boolean).join(' · '));
  add('QUESTION / CONTEXT', r.reviewContext);
  const spoken = r.speakingItems;
  if (spoken?.length) {
    spoken.forEach((item, i) => {
      if (index != null && index !== i) return;
      add((r.taskType === 'listen-repeat' ? 'SENTENCE ' : 'QUESTION ') + (item.number ?? i + 1),
        [item.prompt, 'My transcript — ' + (item.response || '(No response)'), item.feedback].filter(Boolean).join('\n'));
    });
  } else if (index == null) add('MY RESPONSE', r.studentResponse);
  r.answers?.forEach((a, i) => {
    if (index != null && index !== i) return;
    add('QUESTION ' + (i + 1), [a.prompt, a.options?.join(' | '), 'My answer — ' + (a.response || '(blank)'),
      a.correct ? 'Correct' : 'Incorrect', a.expected && 'Expected — ' + a.expected, a.explanation].filter(Boolean).join('\n'));
  });
  const rawMax = r.rawMaxScore ?? r.maxScore;
  const scores = [
    r.bandScore6 != null && 'Band ' + r.bandScore6.toFixed(1) + '/6',
    rawMax && rawMax !== 30 && 'Raw ' + (r.rawScore ?? r.score) + '/' + rawMax,
    'Scaled ' + r.scaledScore30 + '/30',
  ];
  add(index == null ? 'WEBSITE GRADES' : 'WEBSITE GRADES (whole set)', scores.filter(Boolean).join(' · '));
  add(index == null ? 'FEEDBACK' : 'FEEDBACK (whole set)', r.feedbackSummary);
  add(index == null ? 'GRADING DETAILS' : 'GRADING DETAILS (whole set)', index == null ? r.gradingNotes :
    r.gradingNotes?.split('\n').filter(line => !/^Q\d+ — /.test(line)).join('\n'));
  if (index == null) {
    add('CORRECTIONS', r.grammarErrors?.map(e =>
      [e.original + ' → ' + e.corrected, e.explanation].filter(Boolean).join(' — ')).join('\n'));
    if (!spoken?.length || r.taskType !== 'listen-repeat') add(r.taskType === 'listen-repeat' ? 'TARGET SENTENCES' : 'MODEL ANSWER', r.modelAnswer);
  }
  return parts.filter(Boolean).join('\n\n');
}
