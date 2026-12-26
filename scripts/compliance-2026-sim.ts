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

console.log('compliance-2026-sim: ALL CHECKS PASSED');
