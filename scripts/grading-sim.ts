import assert from 'node:assert/strict';
import { evaluateLocally, mergeAiAndLocalEvaluation, parseSpeakingInterviewResponses } from '../src/utils/localEvaluator';
import { normalizeEvalResult } from '../src/server/evaluationHandler';
import { convertToScaledScore, sanitizePracticeRecord } from '../src/utils/scoreTracker';
import { convertScaledToBand6, calculateListenRepeatSessionScore } from '../src/utils/toeflScoring';

for (const section of ['Reading', 'Listening'] as const) {
  assert.equal(convertToScaledScore(0, 10), 0);
  assert.equal(convertToScaledScore(0, 0), 0);
  assert.equal(convertToScaledScore(5, 10), 15);
  const { record } = sanitizePracticeRecord({ section, score: 0, maxScore: 10 });
  assert.equal(record.scaledScore30, 0);
  assert.equal(record.bandScore6, convertScaledToBand6(0, section));
  let previous = 0;
  for (let i = 0; i <= 30; i++) {
    const band = convertScaledToBand6(convertToScaledScore(i, 30), section);
    assert.ok(band >= previous);
    previous = band;
  }
  assert.equal(previous, 6);
}

const ai = {
  criteria: Array.from({length: 4}, () => ({score: 3, feedback: 'Clear organization.'})),
  summary: 'A clear request.',
  rawRubricScore: 3,
  bulletAnalysis: [{status: 'complete', feedback: 'Meeting requested.'}],
};
const prompt = { goals: ['Request a 15-minute meeting during office hours'] };
for (const complete of [false, true]) {
  const response = {body: 'Could we arrange a 15-minute meeting' +
    (complete ? ' during your office hours' : '') + ' to discuss my thesis?'};
  const local = evaluateLocally('write-email', prompt, response);
  const result = normalizeEvalResult(ai, local, 'write-email', response);
  assert.equal(local.bulletAnalysis?.[0].addressed, complete);
  assert.equal(mergeAiAndLocalEvaluation(result, local).bulletAnalysis[0].addressed, complete);
  assert.equal(result.scaledScore, 18);
  assert.equal(result.bandScore6, convertScaledToBand6(18, 'Writing'));
}
assert.equal(evaluateLocally('write-email', prompt, {subject:'Request', body:''}).scaledScore, 0);
const discussion = evaluateLocally('academic-discussion', {}, 'Students benefit from feedback.');
assert.throws(() => normalizeEvalResult({...ai,rawRubricScore:6}, discussion, 'academic-discussion', 'Example'));
assert.equal(normalizeEvalResult({...ai,rawRubricScore:0}, discussion, 'academic-discussion', 'Example').scaledScore, 0);

const answers = ['I study at home.', 'I prefer small groups.', 'I work after school.', ''];
const interview = evaluateLocally('speaking-interview', {}, answers);
const speech = normalizeEvalResult({
  ...ai, questionScores: [5,5,5,5],
  corrections: [{type: 'spelling', original: 'study', corrected: 'studdy'}],
}, interview, 'speaking-interview', answers);
assert.ok(!speech.corrections.some(c => c.type === 'spelling'));
assert.deepEqual(speech.questionScores, [5,5,5,0]);
assert.equal(speech.rawRubricScore, 3.75);
assert.equal(speech.scaledScore, 23);
assert.equal(speech.bandScore6, convertScaledToBand6(23, 'Speaking'));
assert.throws(() => normalizeEvalResult(ai, interview, 'speaking-interview', answers));
assert.equal(parseSpeakingInterviewResponses('My favorite place is the library. '.repeat(40)).answeredCount, 1);
assert.equal(evaluateLocally('speaking-interview', {}, ['', '', '', '']).scaledScore, 0);
assert.equal(calculateListenRepeatSessionScore([0,0], [100,100], 2).scaledScore30, 0);
assert.equal(calculateListenRepeatSessionScore([5,5], [100,100], 2).scaledScore30, 30);
console.log('Four-section grading checks passed');
