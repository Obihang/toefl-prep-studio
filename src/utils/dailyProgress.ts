import type { PracticeRecord } from './scoreTracker';
import type { FullMockExamResult } from './examStorage';
import type { Mistake } from './mistakes';

export interface AnswerDetail {
  prompt: string;
  options?: string[];
  response: string;
  expected: string;
  correct: boolean;
  explanation?: string;
}

export function choiceDetail(
  q: { q?: string; question?: string; options: string[]; answer: number; why?: string; explanation?: string },
  selected?: number, prompt = q.q || q.question || ''
): AnswerDetail {
  return { prompt, options: q.options, response: q.options[selected ?? -1] ?? '',
    expected: q.options[q.answer], correct: selected === q.answer, explanation: q.why || q.explanation };
}

export function localDay(value: string | number | Date) {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return '';
  return [d.getFullYear(), d.getMonth()+1, d.getDate()].map(n => String(n).padStart(2,'0')).join('-');
}

export function dailyProgress(day: string, history: PracticeRecord[], exams: FullMockExamResult[], notes: Mistake[]) {
  const attempts = history.filter(r => localDay(r.date) === day || day === "all").map(r => ({
    startedAt: r.startedAt, submittedAt: r.submittedAt, activeSeconds: r.startedAt ? r.timeSpentSeconds : undefined,
    date: r.date, section: r.section, taskType: r.taskType, title: r.taskTitle,
    score: r.score, maxScore: r.maxScore, rawScore: r.rawScore, rawMaxScore: r.rawMaxScore,
    scaledScore30: r.scaledScore30, bandScore6: r.bandScore6, estimatedSeconds: r.timeSpentSeconds,
    context: r.reviewContext, answers: r.answers ?? null, response: r.studentResponse,
    feedback: r.feedbackSummary, corrections: r.grammarErrors, modelAnswer: r.modelAnswer
  })).reverse();
  const sections = [...new Set(attempts.map(a => a.section))].map(section => {
    const rows = attempts.filter(a => a.section === section);
    const items = rows.flatMap(a => a.answers ?? []);
    const bands = rows.flatMap(a => a.bandScore6 ? [a.bandScore6] : []);
    return { section, attempts: rows.length, estimatedSeconds: rows.reduce((s,a) => s+a.estimatedSeconds,0),
      meanPracticeBand: bands.length ? Number((bands.reduce((s,b)=>s+b,0)/bands.length).toFixed(2)) : null,
      recordedItems: items.length, correct: items.filter(i => i.correct).length,
      incorrect: items.filter(i => !i.correct && i.response).length,
      unanswered: items.filter(i => !i.correct && !i.response).length };
  });
  const mockScores = exams.filter(e => localDay(e.completedAt || e.date) === day || day === "all")
    .map(({setTitle, date, completedAt, overallBand6, totalScore120, sectionScores, details}) =>
      ({setTitle, date, completedAt, overallBand6, totalScore120, sectionScores, details}));
  const notebook = notes.filter(n => localDay(n.createdAt) === day || day === "all")
    .map(({questionId, taskType, userAnswer, correctAnswer, explanation}) =>
      ({question: questionId, taskType, userAnswer, correctAnswer, explanation}));
  return { day, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    scope: 'Saved Exam practice (latest 100 attempts) and completed mocks. Mock elapsedMs includes audio and processing within stages. Shared passages and blanks have page timing. Older mocks may only have scores. Null answers indicate older or open-ended attempts. Counts use recorded items only. Notebook entries may overlap or include Coach and are excluded from counts. Practice bands are estimates.',
    sections, attempts, mockScores, notebook };
}
