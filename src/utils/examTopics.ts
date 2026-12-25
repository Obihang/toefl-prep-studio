import { ACADEMIC_TOPICS, AcademicTopic, isValidAcademicTopic } from '../constants/filters';

function draw<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

// Sample subjects first so a large collection of one subject cannot dominate.
export function pickPracticeItem<T extends { topic?: string }>(
  pool: T[], mode: 'exam' | 'coach', filter: string, previous?: string
): T {
  if (mode !== 'exam' || filter !== 'all') return draw(pool);
  const topics = [...new Set(pool.map(item => item.topic))];
  const next = draw(topics.length > 1 ? topics.filter(t => t !== previous) : topics);
  return draw(pool.filter(item => item.topic === next));
}

// Each task type has its own cycle so background requests for other tasks
// cannot use up the variety intended for the active task.
export function createTopicRotation() {
  const cycles = new Map<string, { remaining: AcademicTopic[], last?: AcademicTopic }>();
  return (type: string, mode: 'exam' | 'coach', filter: string): AcademicTopic => {
    if (isValidAcademicTopic(filter)) return filter;
    if (mode === 'coach') return 'science-tech';
    const cycle = cycles.get(type) ?? { remaining: [] as AcademicTopic[], last: undefined };
    if (!cycle.remaining.length) cycle.remaining = [...ACADEMIC_TOPICS];
    const next = draw(cycle.remaining.filter(t => t !== cycle.last));
    cycle.remaining.splice(cycle.remaining.indexOf(next), 1);
    cycle.last = next;
    cycles.set(type, cycle);
    return next;
  };
}

// Share the shuffled decks across bulk batches, even when the modal reopens.
const seedRotation = createTopicRotation();
export function nextSeedTopic(type: string, mode: string) {
  return seedRotation(mode + '/' + type, 'exam', 'all');
}
