import assert from 'node:assert/strict';
import bank from '../public/question-bank/writing-build-sentence.json';
import { CURATED_BUILD_SENTENCES } from '../src/data/curatedQuestions';
import { COACH_CURATED_BANK } from '../src/utils/coachCuratedBank';
import { normalizeBuildSentenceItem, normalizeBuildSentenceTask, validateNormalizedTask } from '../src/utils/taskNormalizer';
import { handleGenerateTask } from '../src/server/geminiHandler';

async function run() {
  const coach = COACH_CURATED_BANK['build-sentence'][0];
  const seen = new Set<string>();
  for (const task of [...bank, ...CURATED_BUILD_SENTENCES, coach]) {
    const normalized = normalizeBuildSentenceTask(task);
    assert(validateNormalizedTask('build-sentence', normalized));
    assert.equal(normalized.items.length, task.items.length);
    for (const [i, original] of task.items.entries()) {
      // Both practice and mock views normalize again before displaying a row.
      const row = normalizeBuildSentenceItem(normalized.items[i], i);
      assert.equal(row.context, original.context);
      assert.deepEqual(row.targetChunks, original.targetChunks);
      assert(row.targetChunks.length >= 4 && row.targetChunks.length <= 7);
      assert.deepEqual([...row.words].sort(), [...original.targetChunks, ...original.distractorChunks].sort());
      const answer = [row.framePrefix, ...row.targetChunks, row.frameSuffix]
        .join(' ').trim().replace(/ +([?.])/g, '$1');
      assert.equal(answer.toLowerCase(), row.targetSentence.toLowerCase());
      assert(!seen.has(row.targetSentence), row.targetSentence);
      seen.add(row.targetSentence);
    }
  }
  const rows = bank.flatMap(set => set.items);
  assert(rows.filter(row => row.targetChunks.length === 7).length < rows.length / 3);
  assert(rows.filter(row => row.distractorChunks.length).length < rows.length / 2);

  for (const alias of ['build-sentence', 'writing_build_sentence', 'writing-build-sentence']) {
    for (const coachMode of [true, false]) {
      const count = coachMode ? 8 : 5;
      const source: typeof rows = coachMode ? coach.items : bank[0].items;
      const items = source.slice(0, count).map(
        ({ context, framePrefix, frameSuffix, targetChunks, distractorChunks, targetSentence, grammarRule }) =>
          ({ context, framePrefix, frameSuffix, targetChunks, distractorChunks, targetSentence, grammarRule })
      );
      const args = [alias, 'advanced', 'campus-life', {}, { coachMode }] as const;
      const prep = await handleGenerateTask(...args, { step: 'prepare' });
      assert(prep.fullPrompt.includes('exactly ' + count + ' items'));
      const result = await handleGenerateTask(...args, { step: 'validate', draft: { title: 'Practice', items } });
      for (const [i, item] of items.entries()) {
        assert.deepEqual(result.items[i].targetChunks, item.targetChunks);
        assert.deepEqual(result.items[i].distractorChunks, item.distractorChunks);
      }
    }
  }
  console.log(seen.size, 'distinct puzzles and both prompt modes verified');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
