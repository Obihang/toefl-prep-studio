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

export interface ListenRepeatScenarioTheme {
  theme: string;
  sceneId: string;
  examples: string[];
}

export const LISTEN_REPEAT_SCENARIO_THEMES: ListenRepeatScenarioTheme[] = [
  { theme: 'Household Appliances', sceneId: 'coffee-machine', examples: ['office coffee brewer setup', 'smart thermostat programming', 'shared laundry room washer'] },
  { theme: 'Cooking & Food Preparation', sceneId: 'kitchen-prep', examples: ['bakery oven safety and prep', 'culinary class knife station', 'cafe sandwich assembly line'] },
  { theme: 'Public Transportation', sceneId: 'transit-station', examples: ['commuter rail ticket kiosk', 'regional bus terminal boarding', 'city subway transfer concourse'] },
  { theme: 'Museums & Tourism', sceneId: 'museum-gallery', examples: ['art museum audio tour rules', 'historic house preservation tour', 'aquarium exhibit walkway'] },
  { theme: 'Sports & Recreation', sceneId: 'sports-complex', examples: ['campus fitness center check-in', 'indoor climbing wall briefing', 'aquatic center lap lane rules'] },
  { theme: 'Shopping & Customer Service', sceneId: 'customer-service', examples: ['electronics store return counter', 'campus bookstore textbook pickup', 'package parcel locker desk'] },
  { theme: 'Library Facilities', sceneId: 'library-floor', examples: ['library self-checkout & study zones', 'archive reading room orientation', 'media lab printer station'] },
  { theme: 'Community Activities', sceneId: 'community-center', examples: ['neighborhood garden volunteer day', 'community workshop check-in', 'local farmers market booth setup'] },
  { theme: 'Campus Services', sceneId: 'campus-services', examples: ['student ID card & mailroom desk', 'campus shuttle stop procedure', 'IT helpdesk laptop loan'] },
  { theme: 'Arts & Music', sceneId: 'music-studio', examples: ['recording studio console orientation', 'rehearsal room equipment care', 'theater backstage lighting cue'] },
  { theme: 'Workplace Procedures', sceneId: 'workplace-safety', examples: ['warehouse safety gear check-in', 'office fire drill assembly', 'shipping dock badge access'] },
  { theme: 'Equipment Demonstrations', sceneId: 'lab-equipment', examples: ['microscope calibration check', 'fume hood safety procedure', '3D printer lab orientation'] },
  { theme: 'Everyday Instructions', sceneId: 'everyday-kiosk', examples: ['self-service parking payment kiosk', 'airport bag-drop scanner', 'hotel digital check-in terminal'] },
];

export function pickListenRepeatTheme(): ListenRepeatScenarioTheme {
  return draw(LISTEN_REPEAT_SCENARIO_THEMES);
}
