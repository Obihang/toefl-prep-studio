import { normalizeCompleteWordsTask, validateNormalizedTask } from './taskNormalizer';
import { repairSentence } from './questionRepairs';
import { addMockCorrections, mockPaths } from './mockCorrections';
import reviewed from './reviewedRepairs.json';

export type Change = { label: string; before: string; after: string };
export type Plan = { path: string; changes: Change[]; fields: Record<string, any> };
export const repairPaths = [...new Set([...Object.keys(reviewed), ...mockPaths])];
export async function digest(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('');
}

// Pin the source text and keys. A different version must be reviewed separately.
export function fingerprintInput(task: any) {
  return JSON.stringify(
    task.targetChunks
      ? [
          task.context,
          task.answer,
          task.targetSentence,
          task.correctSentence,
          task.framePrefix,
          task.frameSuffix,
          task.words,
          task.scrambledWords,
          task.targetChunks,
          task.distractorChunks,
          task.grammarRule,
          task.explanation,
        ]
      : [task.passage || task.text, task.totalBlanks, task.blanks?.map((b: any) => [b.prefix, b.answer])],
  );
}

export async function planRepair(path: string, row: any): Promise<Plan> {
  const fields: Record<string, any> = {};
  const changes: Change[] = [];
  const plan = { path, fields, changes };
  const approved = (reviewed as Record<string, Record<string, string[]>>)[path];
  if (!row || row.deleted || row.isManualDevEdit || row.isEdited) return plan;
  await addMockCorrections(plan, row, digest);
  if (!approved) return plan;
  const mock = path.startsWith('mock_exam_sets/');
  for (const [stage, hashes] of Object.entries(approved)) {
    const module = row.modules?.[stage];
    if (module?.isEdited || module?.isManualDevEdit) continue;
    const writing = stage === 'writing';
    const task = writing
      ? module?.buildSentence?.items?.[1]
      : mock
        ? module?.completeWords
        : (row.content ?? row);
    if (!task || task.isManualDevEdit || task.isEdited || module?.buildSentence?.isManualDevEdit) continue;
    if (!hashes.includes(await digest(fingerprintInput(task)))) continue;
    if (writing) {
      const fixed = repairSentence(task);
      if (fixed === task) continue;
      const items = [...(fields['modules.writing.buildSentence.items'] ?? module.buildSentence.items)];
      items[1] = fixed;
      fields['modules.writing.buildSentence.items'] = items;
      const assemble = (i: any) =>
        [i.framePrefix, ...i.targetChunks, i.frameSuffix]
          .join(' ')
          .trim()
          .replace(/ +([?.!])/g, '$1');
      changes.push({
        label: row.title + ' · Writing 2',
        before: task.context + ' ' + assemble(task),
        after: fixed.context + ' ' + assemble(fixed),
      });
      continue;
    }
    if (task.taskType && task.taskType !== 'complete-words') continue;
    const fixed = normalizeCompleteWordsTask(task);
    if (fixed.totalBlanks !== 10 || !validateNormalizedTask('complete-words', fixed)) continue;
    const { text, passage, totalBlanks, blanks } = fixed;
    const patch = { text, passage, totalBlanks, blanks };
    if (fingerprintInput(task) === fingerprintInput(patch)) continue;
    const prefix = mock ? 'modules.' + stage + '.completeWords.' : 'content.';
    for (const [field, value] of Object.entries(patch)) {
      if (mock || row.content) fields[prefix + field] = value;
      if (!mock && (!row.content || field in row)) fields[field] = value;
    }
    if (!mock) fields.contentHash = await digest('complete-words:::' + text.trim().toLowerCase());
    changes.push({
      label: (mock ? row.title + ' · ' : '') + task.title,
      before: task.passage || task.text,
      after: text,
    });
  }
  return plan;
}

// Firestore queries and transactions can deserialize maps in different key orders.
// Arrays (especially answer tiles and writing items) must keep their order.
export function sameRepairValue(a: any, b: any): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((item, i) => sameRepairValue(item, b[i]))
    );
  }
  if (Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype)
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && sameRepairValue(a[key], b[key]))
  );
}

export function repairSaved(plan: Plan, row: any): boolean {
  return Object.entries(plan.fields).every(([path, expected]) =>
    sameRepairValue(expected, path.split('.').reduce((obj, key) => obj?.[key], row)),
  );
}
