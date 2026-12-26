import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CURATED_LISTEN_REPEAT, CURATED_SPEAKING_INTERVIEWS } from '../src/data/curatedQuestions';
import { CURATED_MOCK_EXAM_SETS } from '../src/utils/mockExamSetsBank';
import { evaluateLocally } from '../src/utils/localEvaluator';

const readSrc = (relPath: string) => fs.readFileSync(path.resolve(relPath), 'utf8');

const lrView = readSrc('src/components/tasks/ListenRepeatView.tsx');
const siView = readSrc('src/components/tasks/SpeakingInterviewView.tsx');
const stepBar = readSrc('src/components/shared/StepProgressBar.tsx');
const mockAudio = readSrc('src/components/mock/Audio.tsx');

// 1. Protect future prompts & Exam vs Coach review gating
assert.ok(
  lrView.includes('const canEnterReview = !isBusy && (coachMode ? completedCount > 0 : allSentencesChecked);'),
  'ListenRepeatView must gate Exam review on allSentencesChecked and block when isBusy',
);
assert.ok(
  lrView.includes('if (!allSentencesChecked && !st?.checked) return null;'),
  'ListenRepeatView must hide unattempted sentences in Coach partial review',
);
assert.ok(
  lrView.includes('readOnly={!coachMode}'),
  'ListenRepeatView must keep Exam StepProgressBar readOnly',
);

assert.ok(
  siView.includes(
    'const canEnterReview = !isBusy && (coachMode ? answeredCount > 0 : allQuestionsAttempted);',
  ),
  'SpeakingInterviewView must gate Exam review on allQuestionsAttempted and block when isBusy',
);
assert.ok(
  siView.includes('if (!allQuestionsAttempted && !ans) return null;'),
  'SpeakingInterviewView must hide unattempted questions in Coach partial review even after grading',
);
assert.ok(
  siView.includes('if (allAttemptedNow) {'),
  'SpeakingInterviewView must not auto-review or auto-grade a partial interview on the last question',
);
assert.ok(
  siView.includes('readOnly={!coachMode}'),
  'SpeakingInterviewView must keep Exam StepProgressBar readOnly',
);

// 2. Safe auto-flow, 500ms timer cancellation, & STT failure preservation
for (const [name, src] of [
  ['ListenRepeatView', lrView],
  ['SpeakingInterviewView', siView],
] as const) {
  assert.ok(
    src.includes('clearPendingAutoAdvance'),
    `${name} must clear pending auto-advance timers`,
  );
  assert.ok(
    src.includes('taskSessionIdRef.current !== sessionAt') ||
      src.includes('taskSessionIdRef.current !== sessionAtCheck') ||
      src.includes('taskSessionIdRef.current !== sessionAtStop'),
    `${name} must guard late callbacks with taskSessionIdRef`,
  );
  assert.ok(
    src.includes('viewModeRef.current === \'practice\'') ||
      src.includes("viewModeRef.current !== 'practice'"),
    `${name} must guard auto-flow callbacks against leaving practice view`,
  );
  assert.ok(
    src.includes('isPaused()'),
    `${name} must check isPaused() in delayed auto-flow callbacks`,
  );
  assert.ok(
    src.includes('voiceSessionRef.current.abort()'),
    `${name} must abort active voice sessions on reset/unmount`,
  );
}

assert.ok(
  siView.includes('if (sttFailed) {\n        return;\n      }'),
  'SpeakingInterviewView must keep current question for retry and skip auto-advance/auto-grade on STT failure',
);
assert.ok(
  siView.includes('!result.isSilent && result.audioBlob'),
  'SpeakingInterviewView must distinguish technical STT failure from legitimate timed silence',
);
assert.ok(
  siView.includes('Retry STT'),
  'SpeakingInterviewView must expose Retry STT when audio is preserved after STT failure',
);

// 3. StepProgressBar horizontal-only scroll & keyboard/progress semantics
assert.ok(!stepBar.includes('scrollIntoView'), 'StepProgressBar must not call scrollIntoView');
assert.ok(stepBar.includes('container.scrollTo'), 'StepProgressBar must scroll container horizontally');
assert.ok(
  stepBar.includes("role={isInteractive ? 'tablist' : 'progressbar'}"),
  'StepProgressBar must use non-interactive progressbar for readOnly steps and tablist when interactive',
);
assert.ok(
  stepBar.includes('ArrowRight') &&
    stepBar.includes('ArrowLeft') &&
    stepBar.includes('preventScroll: true'),
  'StepProgressBar must support keyboard navigation without vertical page scroll',
);

// 4. Mock Speaking uses readOnly StepProgressBar
assert.ok(
  mockAudio.includes('<StepProgressBar') && mockAudio.includes('readOnly={true}'),
  'Mock Speaking must render readOnly StepProgressBar',
);

// 5. Behavioral scoring checks: 7-item Exam, 12-item Coach, 4-question Interview, Mock
assert.ok(CURATED_LISTEN_REPEAT.length > 0, 'Curated Listen & Repeat bank must be non-empty');
const exam7 = CURATED_LISTEN_REPEAT[0];
assert.equal(exam7.sentences.length, 7, 'Exam Listen & Repeat must have 7 sentences');
const exam7Res = evaluateLocally('listen-repeat', exam7, exam7.sentences);
assert.equal(exam7Res.listenRepeatDiagnostics?.length, 7, 'Exam Listen & Repeat must score all 7 items');

const coach12Sentences = Array.from(
  { length: 12 },
  (_, i) => `Academic sentence number ${i + 1} is spoken clearly.`,
);
const coach12Res = evaluateLocally(
  'listen-repeat',
  { sentences: coach12Sentences },
  coach12Sentences,
);
assert.equal(coach12Res.listenRepeatDiagnostics?.length, 12, 'Coach Listen & Repeat must score 12 items');

assert.ok(CURATED_SPEAKING_INTERVIEWS.length > 0, 'Curated Speaking Interview bank must be non-empty');
const interview4 = CURATED_SPEAKING_INTERVIEWS[0];
assert.equal(interview4.questions.length, 4, 'Speaking Interview must have 4 questions');
const interviewRes = evaluateLocally(
  'speaking-interview',
  interview4,
  interview4.questions.map((q, idx) => ({
    question: q.question,
    transcript: `This is a detailed response for question ${idx + 1} with concrete examples.`,
    studentResponse: `This is a detailed response for question ${idx + 1} with concrete examples.`,
    wpm: 130,
    fillerCount: 0,
  })),
);
assert.ok(interviewRes.bandScore > 0 && interviewRes.rawRubricScore > 0, 'Speaking Interview must produce valid rubric and band scores');

assert.ok(CURATED_MOCK_EXAM_SETS.length > 0, 'Mock exam sets must be non-empty');
for (const set of CURATED_MOCK_EXAM_SETS) {
  assert.equal(set.modules.speaking.listenRepeat.sentences.length, 7, `Mock ${set.id} L&R must have 7 items`);
  assert.equal(set.modules.speaking.speakingInterview.questions.length, 4, `Mock ${set.id} Interview must have 4 items`);
}

console.log('speaking-followup-sim: ALL CHECKS PASSED');
