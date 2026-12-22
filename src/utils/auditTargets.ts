import { sameRepairValue } from './planRepair';
import { canonicalizeTaskType } from './taskNormalizer';

export const auditBanks = { questions: 'Exam', coach_questions: 'Coach', mock_exam_sets: 'Mock sets' };
export type Bank = keyof typeof auditBanks;
type Data = Record<string, any>;
export type AuditTarget = {
  path: string;
  prefix: string;
  type: string;
  content: Data;
  label: string;
  protected: boolean;
  mirrors: Data;
};

const mockTypes: Record<string, string> = {
  completeWords: 'complete-words',
  dailyLife: 'daily-life',
  readingPassage: 'reading-academic',
  chooseResponse: 'listening-choose-response',
  conversation: 'listening-dialogue',
  announcement: 'listening-announcement',
  academicTalk: 'listening-academic-talk',
  buildSentence: 'build-sentence',
  writeEmail: 'write-email',
  academicDiscussion: 'academic-discussion',
  listenRepeat: 'listen-repeat',
  speakingInterview: 'speaking-interview',
};

const allowed = new Set([
  'questions',
  'items',
  'answer',
  'correctAnswer',
  'why',
  'explanation',
  'text',
  'passage',
  'blanks',
  'totalBlanks',
]);
const edited = (row: Data) => !!(row.isManualDevEdit || row.isEdited);
const object = (v: any) => v && typeof v === 'object' && !Array.isArray(v);

// Enumerate targets from trusted Firestore snapshots. Never accept paths from a model.
export function enumerateTargets(bank: Bank, id: string, row: Data): AuditTarget[] {
  if (!row || row.deleted) return [];
  const path = bank + '/' + id;
  if (bank !== 'mock_exam_sets') {
    const nested = object(row.content);
    const content = nested ? row.content : row;
    const raw = row.taskType || content.taskType;
    const type = raw ? canonicalizeTaskType(raw) : '';
    const mirrors = nested ? Object.fromEntries(Object.entries(row).filter(([k]) => allowed.has(k))) : {};
    return [
      {
        path,
        prefix: nested ? 'content.' : '',
        type,
        content,
        label: String(content.title || row.title || type || id),
        protected: edited(row) || edited(content) || !raw,
        mirrors,
      },
    ];
  }
  const results: AuditTarget[] = [];
  for (const [stage, module] of Object.entries<any>(row.modules || {})) {
    if (!/^[a-zA-Z0-9_]+$/.test(stage) || !object(module)) continue;
    for (const [key, type] of Object.entries(mockTypes)) {
      const content = module[key];
      if (!object(content) || content.deleted) continue;
      results.push({
        path,
        prefix: 'modules.' + stage + '.' + key + '.',
        type,
        content,
        label: [row.title || id, stage, content.title || key].join(' · '),
        protected: edited(row) || edited(module) || edited(content),
        mirrors: {},
      });
    }
  }
  return results;
}

export type Patch = Record<string, any>;
export function planAuditPatch(target: AuditTarget, corrected: Data): Patch {
  if (target.protected || !object(corrected)) throw Error('Manual review required.');
  const patch: Patch = {};
  for (const field of new Set([...Object.keys(target.content), ...Object.keys(corrected)])) {
    if (sameRepairValue(target.content[field], corrected[field])) continue;
    if (!allowed.has(field) || corrected[field] === undefined)
      throw Error('Unsupported change. Review manually.');
    patch[target.prefix + field] = corrected[field];
    if (Object.hasOwn(target.mirrors, field)) patch[field] = corrected[field];
  }
  if (!Object.keys(patch).length) throw Error('No changes proposed.');
  return patch;
}

export function assertUnchanged(target: AuditTarget, row: Data | undefined) {
  const [bank, id] = target.path.split('/');
  const fresh = row && enumerateTargets(bank as Bank, id, row).find((t) => t.prefix === target.prefix);
  if (!fresh || !sameRepairValue(target, fresh))
    throw Error('Record changed. Reload the audit before applying.');
}

export function readField(row: Data | undefined, field: string) {
  return field.split('.').reduce<any>((o, k) => o?.[k], row);
}
export function verifyPatch(row: Data | undefined, patch: Patch) {
  return (
    !!row &&
    !row.deleted &&
    Object.entries(patch).every(([field, value]) => sameRepairValue(readField(row, field), value))
  );
}
