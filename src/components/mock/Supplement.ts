import type { ExamTaskBundle } from '../ExamEngine';
import { getLoadedCuratedTasks } from '../../utils/questionBankStorage';
import { normalizeTaskData } from '../../utils/taskNormalizer';

export interface Supplement {
  daily: ExamTaskBundle['dailyLifeMod1'][];
  academic: ExamTaskBundle['readingMod1'][];
  response: ExamTaskBundle['chooseResponseMod1'][];
  announcement: ExamTaskBundle['announcementMod1'][];
  talk: ExamTaskBundle['academicTalkMod1'][];
  build: ExamTaskBundle['buildSentence'][];
}
export type FullBundle = ExamTaskBundle & { extra: Supplement };

// Read the site's bundled questions without writing attempts to practice history.
async function pool<T>(type: string, signal: AbortSignal): Promise<T[]> {
  let raw: unknown[];
  try {
    const res = await fetch('/question-bank/' + type + '.json', { signal });
    if (!res.ok) throw new Error();
    raw = await res.json();
    if (!Array.isArray(raw)) throw new Error();
  } catch {
    raw = getLoadedCuratedTasks(type, 'all', 'all');
  }
  return raw.flatMap((row) => {
    try {
      return [normalizeTaskData(row, type) as T];
    } catch {
      return [];
    }
  });
}
export async function loadSupplement(signal: AbortSignal): Promise<Supplement> {
  const [daily, academic, response, announcement, talk, build] = await Promise.all([
    pool<Supplement['daily'][number]>('daily-life', signal),
    pool<Supplement['academic'][number]>('reading-academic', signal),
    pool<Supplement['response'][number]>('listening-choose-response', signal),
    pool<Supplement['announcement'][number]>('listening-announcement', signal),
    pool<Supplement['talk'][number]>('listening-academic-talk', signal),
    pool<Supplement['build'][number]>('writing-build-sentence', signal),
  ]);
  return { daily, academic, response, announcement, talk, build };
}

// Keep the two modules in disjoint pools even when routing changes the main tasks.
export function candidates<T extends { id?: string; title: string }>(
  b: FullBundle,
  list: T[],
  reserved: T[],
  second: boolean,
) {
  const key = b.completeWordsMod1.id || b.completeWordsMod1.title;
  const offset = Array.from(key).reduce((sum, c) => sum + c.charCodeAt(0), 0) % Math.max(1, list.length);
  const used = new Set(reserved.map(r => r.title.trim().toLowerCase()));
  return [...list.slice(offset), ...list.slice(0, offset)].filter(t => {
    const key = t.title.trim().toLowerCase();
    if (used.has(key) || reserved.some(r => r.id && r.id === t.id)) return false;
    used.add(key);
    return true;
  }).filter(
    (t, i) =>
      i % 2 === Number(second) && !reserved.some((r) => (r.id && r.id === t.id) || r.title === t.title),
  );
}
