import assert from 'node:assert/strict';
import {
  SCENE_ZONES,
  validateSceneMetadata,
  inferFallbackScene,
} from '../src/utils/sceneMetadataValidator';
import {
  CURATED_LISTEN_REPEAT,
  CURATED_SPEAKING_INTERVIEWS,
} from '../src/data/curatedQuestions';
import { CURATED_MOCK_EXAM_SETS } from '../src/utils/mockExamSetsBank';
import { evaluateLocally } from '../src/utils/localEvaluator';
import { isHighQualityTask } from '../src/utils/questionValidator';

// 1. Validate all 13 scene templates
assert.equal(Object.keys(SCENE_ZONES).length, 13, 'Expected 13 built-in SVG scene templates');

// 2. Validate custom AI SVG acceptance & XSS/text rejection
const validCustom = validateSceneMetadata({
  sceneId: 'custom',
  theme: 'Household Appliances',
  title: 'Espresso Maker',
  customSvg: {
    viewBox: '0 0 400 250',
    background: '#f8fafc',
    elements: [
      { tag: 'rect', zoneId: 'tank', x: 20, y: 30, width: 60, height: 100, fill: '#bae6fd' },
      { tag: 'circle', zoneId: 'dial', cx: 200, cy: 100, r: 24, fill: '#334155' },
    ],
  },
  sentenceHighlights: [
    { zoneId: 'tank', action: 'glow' },
    { zoneId: 'dial', action: 'pulse' },
  ],
});
assert.ok(validCustom && validCustom.sceneId === 'custom', 'Valid custom SVG should pass');

const rejectedScript = validateSceneMetadata({
  sceneId: 'custom',
  theme: 'Test',
  title: 'Bad SVG',
  customSvg: {
    elements: [
      { tag: 'script' as any, x: 0, y: 0 },
    ],
  },
  sentenceHighlights: [{ zoneId: 'tank', action: 'glow' }],
});
assert.equal(rejectedScript, null, 'Script tag in custom SVG must be rejected');

const rejectedUnsafeD = validateSceneMetadata({
  sceneId: 'custom',
  theme: 'Test',
  title: 'Bad Path',
  customSvg: {
    elements: [
      { tag: 'path', zoneId: 'p1', d: 'M0 0 javascript:alert(1)' },
    ],
  },
  sentenceHighlights: [{ zoneId: 'p1', action: 'glow' }],
});
assert.equal(rejectedUnsafeD, null, 'Unsafe path string must be rejected');

// 3. Fallback scene inference
const fallback = inferFallbackScene('everyday', 'Breakroom Coffee Machine', [
  'Fill the water reservoir.',
]);
assert.equal(fallback.sceneId, 'coffee-machine');
assert.equal(fallback.sentenceHighlights.length, 7);

// 4. Curated Listen & Repeat: zero "Welcome to...", 7 sentences, valid sceneMetadata
for (const lr of CURATED_LISTEN_REPEAT) {
  assert.equal(lr.sentences.length, 7, `${lr.id} must have 7 sentences`);
  assert.ok(
    !lr.sentences.some((s) => /^\s*welcome\s+to\b/i.test(s)),
    `${lr.id} must not start with "Welcome to"`,
  );
  assert.ok(validateSceneMetadata(lr.sceneMetadata), `${lr.id} must have valid sceneMetadata`);
  assert.ok(isHighQualityTask(lr, 'listen-repeat'), `${lr.id} must pass isHighQualityTask`);
}

// 5. Curated Speaking Interviews: 4 connected questions with spokenIntro / transitionCue
for (const si of CURATED_SPEAKING_INTERVIEWS) {
  assert.equal(si.questions.length, 4, `${si.id} must have 4 questions`);
  assert.ok(si.questions[0].spokenIntro, `${si.id} Q1 must have spokenIntro`);
  for (let i = 1; i < 4; i++) {
    assert.ok(si.questions[i].transitionCue, `${si.id} Q${i + 1} must have transitionCue`);
  }
}

// 6. Mock Exam Sets: zero "Welcome to...", valid sceneMetadata, interview intros/transitions
for (const mock of CURATED_MOCK_EXAM_SETS) {
  const lr = mock.modules.speaking.listenRepeat;
  assert.equal(lr.sentences.length, 7, `${mock.id} listenRepeat must have 7 sentences`);
  assert.ok(
    !lr.sentences.some((s) => /^\s*welcome\s+to\b/i.test(s)),
    `${mock.id} listenRepeat must not start with "Welcome to"`,
  );
  assert.ok(validateSceneMetadata((lr as any).sceneMetadata), `${mock.id} must have valid sceneMetadata`);
  const si = mock.modules.speaking.speakingInterview;
  assert.equal(si.questions.length, 4, `${mock.id} speakingInterview must have 4 questions`);
  assert.ok((si.questions[0] as any).spokenIntro, `${mock.id} Q1 must have spokenIntro`);
}

// 7. Listen & Repeat diagnostic diffing (articles/prepositions, ignores | and punctuation)
const diagRes = evaluateLocally(
  'listen-repeat',
  {
    sentences: [
      'First, | fill | the clear | water reservoir.',
      'Press the button on the control panel.',
    ],
  },
  [
    'first fill clear water reservoir',
    'Press the button on the control panel!',
  ],
);
assert.ok(Array.isArray(diagRes.listenRepeatDiagnostics) && diagRes.listenRepeatDiagnostics.length >= 2);
assert.equal(diagRes.listenRepeatDiagnostics[0].exactRepetition, false);
assert.ok(
  diagRes.listenRepeatDiagnostics[0].missingArticlesPrepositions.includes('the'),
  'Should detect missing article "the"',
);
assert.equal(diagRes.listenRepeatDiagnostics[1].exactRepetition, true, 'Should ignore punctuation');

// 8. Single-item Speaking regression checks: no card scrollIntoView & StepProgressBar used
import fs from 'node:fs';
import path from 'node:path';
const lrView = fs.readFileSync(
  path.resolve('src/components/tasks/ListenRepeatView.tsx'),
  'utf8',
);
const siView = fs.readFileSync(
  path.resolve('src/components/tasks/SpeakingInterviewView.tsx'),
  'utf8',
);
assert.ok(!lrView.includes('scrollIntoView'), 'ListenRepeatView must not call scrollIntoView');
assert.ok(!siView.includes('scrollIntoView'), 'SpeakingInterviewView must not call scrollIntoView');
assert.ok(lrView.includes('StepProgressBar'), 'ListenRepeatView must use StepProgressBar');
assert.ok(siView.includes('StepProgressBar'), 'SpeakingInterviewView must use StepProgressBar');

// 8b. StepProgressBar horizontal-only scroll & readOnly semantics
const stepBar = fs.readFileSync(
  path.resolve('src/components/shared/StepProgressBar.tsx'),
  'utf8',
);
assert.ok(!stepBar.includes('scrollIntoView'), 'StepProgressBar must not call scrollIntoView');
assert.ok(stepBar.includes('container.scrollTo'), 'StepProgressBar must scroll overflow container horizontally');
assert.ok(stepBar.includes("role={isInteractive ? 'tablist' : 'progressbar'}"), 'StepProgressBar must use progressbar for readOnly');

// 8c. Exam review gating, partial Coach filtering, 500ms timer cancellation & STT failure handling
assert.ok(lrView.includes('allSentencesChecked'), 'ListenRepeatView must gate Exam review on allSentencesChecked');
assert.ok(lrView.includes('if (!allSentencesChecked && !st?.checked) return null;'), 'ListenRepeatView must hide unattempted items in partial Coach review');
assert.ok(lrView.includes('clearPendingAutoAdvance') && lrView.includes('taskSessionIdRef'), 'ListenRepeatView must cancel stale 500ms auto-advance');

assert.ok(siView.includes('allQuestionsAttempted'), 'SpeakingInterviewView must gate Exam review on allQuestionsAttempted');
assert.ok(siView.includes('if (!allQuestionsAttempted && !ans) return null;'), 'SpeakingInterviewView must hide unattempted items in partial Coach review');
assert.ok(siView.includes('if (sttFailed) {') && siView.includes('clearPendingAutoAdvance'), 'SpeakingInterviewView must not auto-advance or auto-grade on STT failure');

// 9. Coach 12-sentence Listen & Repeat scoring & retention
const coach12 = Array.from({ length: 12 }, (_, i) => `Sentence number ${i + 1} is spoken clearly.`);
const coachRes = evaluateLocally('listen-repeat', { sentences: coach12 }, coach12);
assert.equal(coachRes.listenRepeatDiagnostics?.length, 12, 'Should retain all 12 Coach sentences');

console.log('compliance-2026-sim: ALL CHECKS PASSED');
