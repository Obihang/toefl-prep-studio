/**
 * Preview reviewed legacy repairs. --out writes a new Dev Admin backup exclusively.
 * Neither arbitrary formatter changes nor model guesses are applied to the bank.
 */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { normalizeCompleteWordsTask, validateNormalizedTask } from '../src/utils/taskNormalizer';
import { repairPassage, repairSentence } from '../src/utils/questionRepairs';

const [file, flag, output, extra] = process.argv.slice(2);
if (!file || (flag && (flag !== '--out' || !output)) || extra)
  throw Error('Usage: tsx scripts/repair-questions.ts backup.json [--out new.json]');
const db = JSON.parse(fs.readFileSync(file, 'utf8'));
assert(db?.examBank && Array.isArray(db.mockExamSets), 'Expected Dev Admin export');
const changes: object[] = [];
const plain = (text: string) =>
  text
    .replace(/[\[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
function repair(row: any, kind: string, path: string) {
  const t = row.content ?? row;
  if (row.isManualDevEdit || t.isManualDevEdit) return;
  if (kind === 'complete-words') {
    const before = plain(t.passage || t.text || '');
    const after = repairPassage(before);
    const syncCount =
      t.mode !== 'coach' &&
      !t.coachMode &&
      [8, 9].includes(t.totalBlanks) &&
      normalizeCompleteWordsTask(t).totalBlanks === 10;
    if (before === after && !syncCount) return;
    const task = normalizeCompleteWordsTask(t);
    const expected = after
      .replace(
        /Consequently, contemporary researchers continue to refine analytical models to account for these intricate systemic interactions\.$/,
        '',
      )
      .trim();
    assert.equal(plain(task.text), expected, path);
    assert.equal(task.totalBlanks, t.mode === 'coach' || t.coachMode ? 25 : 10, path);
    assert(validateNormalizedTask(kind, task), path);
    assert.equal(normalizeCompleteWordsTask(task).text, task.text, path);
    changes.push({ path, before, after: expected, previousCount: t.totalBlanks, newCount: task.totalBlanks });
    for (const copy of new Set([row, t])) {
      Object.assign(copy, task);
      if ('contentHash' in copy)
        copy.contentHash = createHash('sha256')
          .update(kind + ':::' + task.text.toLowerCase().trim())
          .digest('hex');
    }
  } else if (kind === 'build-sentence') {
    t.items.forEach((item: any, i: number) => {
      const fixed = repairSentence(item);
      if (fixed === item) return;
      const tiles = [...fixed.words];
      for (const chunk of fixed.targetChunks) {
        assert(tiles.includes(chunk), path);
        tiles.splice(tiles.indexOf(chunk), 1);
      }
      const assembled = [fixed.framePrefix, ...fixed.targetChunks, fixed.frameSuffix]
        .join(' ')
        .trim()
        .replace(/ +([?.!])/g, '$1');
      assert.equal(assembled.toLowerCase(), fixed.answer.toLowerCase(), path);
      changes.push({ path, item: i + 1, before: item, after: fixed });
      t.items[i] = fixed;
      if (row !== t && Array.isArray(row.items)) row.items[i] = fixed;
    });
  }
}
for (const name of ['examBank', 'coachBank']) {
  for (const kind of ['complete-words', 'build-sentence']) {
    for (const row of db[name]?.[kind] ?? []) repair(row, kind, name + '/' + row.id);
  }
}
for (const set of db.mockExamSets) {
  for (const [stage, module] of Object.entries<any>(set.modules)) {
    if (module.completeWords) repair(module.completeWords, 'complete-words', set.id + '/' + stage);
    if (module.buildSentence) repair(module.buildSentence, 'build-sentence', set.id + '/' + stage);
  }
}
if (output) fs.writeFileSync(output, JSON.stringify(db, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
console.log(JSON.stringify({ count: changes.length, changes }, null, 2));
