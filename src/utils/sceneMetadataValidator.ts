import type {
  CustomSvgSceneSpec,
  FocusBox,
  HighlightAction,
  ListenRepeatSceneMetadata,
  SafeSvgElement,
  SafeSvgTag,
  SceneTemplateId,
  SentenceHighlight,
} from '../types/listenRepeatScene';

export interface ZoneDefinition {
  id: string;
  focusBox: FocusBox;
}

export const SCENE_ZONES: Record<SceneTemplateId, ZoneDefinition[]> = {
  'coffee-machine': [
    { id: 'reservoir', focusBox: { x: 42, y: 46, w: 68, h: 122 } },
    { id: 'filter', focusBox: { x: 145, y: 54, w: 86, h: 52 } },
    { id: 'timer', focusBox: { x: 256, y: 52, w: 92, h: 44 } },
    { id: 'drip-tray', focusBox: { x: 122, y: 194, w: 132, h: 36 } },
    { id: 'control-panel', focusBox: { x: 256, y: 104, w: 92, h: 72 } },
    { id: 'max-water-level', focusBox: { x: 46, y: 72, w: 60, h: 24 } },
    { id: 'cleaning-indicator', focusBox: { x: 266, y: 184, w: 72, h: 34 } },
  ],
  'kitchen-prep': [
    { id: 'cutting-board', focusBox: { x: 38, y: 152, w: 112, h: 62 } },
    { id: 'stove-burner', focusBox: { x: 170, y: 138, w: 100, h: 78 } },
    { id: 'measuring-cup', focusBox: { x: 286, y: 134, w: 74, h: 74 } },
    { id: 'mixing-bowl', focusBox: { x: 52, y: 72, w: 90, h: 62 } },
    { id: 'oven-dial', focusBox: { x: 178, y: 54, w: 84, h: 56 } },
    { id: 'spice-rack', focusBox: { x: 282, y: 42, w: 86, h: 74 } },
    { id: 'timer-bell', focusBox: { x: 146, y: 20, w: 54, h: 40 } },
  ],
  'transit-station': [
    { id: 'ticket-kiosk', focusBox: { x: 24, y: 92, w: 78, h: 128 } },
    { id: 'departure-board', focusBox: { x: 116, y: 24, w: 168, h: 68 } },
    { id: 'fare-gate', focusBox: { x: 118, y: 136, w: 92, h: 86 } },
    { id: 'platform-sign', focusBox: { x: 298, y: 34, w: 78, h: 54 } },
    { id: 'luggage-locker', focusBox: { x: 296, y: 104, w: 84, h: 114 } },
    { id: 'route-map', focusBox: { x: 24, y: 24, w: 78, h: 58 } },
    { id: 'waiting-bench', focusBox: { x: 218, y: 152, w: 70, h: 64 } },
  ],
  'museum-gallery': [
    { id: 'info-desk', focusBox: { x: 24, y: 138, w: 92, h: 84 } },
    { id: 'audio-guide', focusBox: { x: 36, y: 62, w: 66, h: 66 } },
    { id: 'sculpture-pedestal', focusBox: { x: 152, y: 84, w: 92, h: 136 } },
    { id: 'wall-painting', focusBox: { x: 134, y: 22, w: 128, h: 54 } },
    { id: 'gallery-map', focusBox: { x: 282, y: 32, w: 92, h: 72 } },
    { id: 'gift-shop', focusBox: { x: 282, y: 118, w: 92, h: 102 } },
    { id: 'exit-stairs', focusBox: { x: 118, y: 164, w: 46, h: 58 } },
  ],
  'sports-complex': [
    { id: 'check-in-counter', focusBox: { x: 22, y: 132, w: 92, h: 90 } },
    { id: 'locker-room', focusBox: { x: 24, y: 34, w: 88, h: 84 } },
    { id: 'running-track', focusBox: { x: 128, y: 34, w: 144, h: 84 } },
    { id: 'court-scoreboard', focusBox: { x: 148, y: 128, w: 104, h: 48 } },
    { id: 'equipment-rack', focusBox: { x: 286, y: 38, w: 90, h: 86 } },
    { id: 'hydration-station', focusBox: { x: 288, y: 138, w: 86, h: 82 } },
    { id: 'first-aid', focusBox: { x: 158, y: 184, w: 84, h: 46 } },
  ],
  'customer-service': [
    { id: 'queue-number', focusBox: { x: 26, y: 30, w: 84, h: 68 } },
    { id: 'service-counter', focusBox: { x: 124, y: 110, w: 148, h: 108 } },
    { id: 'receipt-printer', focusBox: { x: 132, y: 42, w: 72, h: 58 } },
    { id: 'card-terminal', focusBox: { x: 214, y: 42, w: 62, h: 58 } },
    { id: 'return-bin', focusBox: { x: 28, y: 124, w: 80, h: 96 } },
    { id: 'pickup-shelf', focusBox: { x: 288, y: 32, w: 88, h: 110 } },
    { id: 'packaging-station', focusBox: { x: 288, y: 152, w: 88, h: 68 } },
  ],
  'library-floor': [
    { id: 'reference-desk', focusBox: { x: 24, y: 130, w: 96, h: 92 } },
    { id: 'self-checkout', focusBox: { x: 28, y: 32, w: 88, h: 86 } },
    { id: 'book-stacks', focusBox: { x: 138, y: 26, w: 124, h: 96 } },
    { id: 'quiet-study', focusBox: { x: 138, y: 134, w: 124, h: 88 } },
    { id: 'printer-station', focusBox: { x: 280, y: 30, w: 94, h: 86 } },
    { id: 'return-slot', focusBox: { x: 280, y: 128, w: 94, h: 48 } },
    { id: 'group-room', focusBox: { x: 280, y: 184, w: 94, h: 44 } },
  ],
  'community-center': [
    { id: 'bulletin-board', focusBox: { x: 24, y: 28, w: 96, h: 86 } },
    { id: 'sign-in-table', focusBox: { x: 24, y: 132, w: 96, h: 90 } },
    { id: 'main-hall', focusBox: { x: 136, y: 32, w: 128, h: 94 } },
    { id: 'craft-workshop', focusBox: { x: 136, y: 138, w: 128, h: 84 } },
    { id: 'garden-patio', focusBox: { x: 280, y: 28, w: 96, h: 94 } },
    { id: 'refreshment-bar', focusBox: { x: 280, y: 136, w: 96, h: 86 } },
    { id: 'donation-box', focusBox: { x: 168, y: 108, w: 64, h: 36 } },
  ],
  'campus-services': [
    { id: 'id-card-office', focusBox: { x: 24, y: 32, w: 92, h: 88 } },
    { id: 'advisor-window', focusBox: { x: 24, y: 134, w: 92, h: 88 } },
    { id: 'mailroom-lockers', focusBox: { x: 134, y: 30, w: 132, h: 92 } },
    { id: 'it-helpdesk', focusBox: { x: 134, y: 136, w: 132, h: 86 } },
    { id: 'shuttle-stop', focusBox: { x: 282, y: 30, w: 94, h: 92 } },
    { id: 'housing-board', focusBox: { x: 282, y: 136, w: 94, h: 86 } },
    { id: 'directory-stand', focusBox: { x: 172, y: 110, w: 56, h: 36 } },
  ],
  'music-studio': [
    { id: 'mixing-console', focusBox: { x: 126, y: 118, w: 148, h: 96 } },
    { id: 'microphone-stand', focusBox: { x: 30, y: 40, w: 80, h: 170 } },
    { id: 'studio-monitors', focusBox: { x: 136, y: 28, w: 128, h: 74 } },
    { id: 'keyboard-rack', focusBox: { x: 284, y: 124, w: 92, h: 90 } },
    { id: 'headphone-hook', focusBox: { x: 288, y: 34, w: 82, h: 74 } },
    { id: 'cable-patchbay', focusBox: { x: 134, y: 196, w: 132, h: 34 } },
    { id: 'recording-light', focusBox: { x: 170, y: 10, w: 60, h: 28 } },
  ],
  'workplace-safety': [
    { id: 'hard-hat-rack', focusBox: { x: 24, y: 32, w: 90, h: 86 } },
    { id: 'badge-scanner', focusBox: { x: 24, y: 134, w: 90, h: 86 } },
    { id: 'control-switch', focusBox: { x: 138, y: 34, w: 124, h: 86 } },
    { id: 'safety-barrier', focusBox: { x: 138, y: 136, w: 124, h: 86 } },
    { id: 'extinguisher', focusBox: { x: 284, y: 32, w: 88, h: 92 } },
    { id: 'emergency-exit', focusBox: { x: 284, y: 136, w: 88, h: 86 } },
    { id: 'warning-beacon', focusBox: { x: 172, y: 106, w: 56, h: 36 } },
  ],
  'lab-equipment': [
    { id: 'eyewash-station', focusBox: { x: 24, y: 32, w: 88, h: 88 } },
    { id: 'fume-hood', focusBox: { x: 128, y: 26, w: 144, h: 104 } },
    { id: 'microscope-bench', focusBox: { x: 24, y: 134, w: 92, h: 88 } },
    { id: 'centrifuge', focusBox: { x: 132, y: 142, w: 92, h: 80 } },
    { id: 'refrigerator', focusBox: { x: 286, y: 30, w: 88, h: 112 } },
    { id: 'biohazard-bin', focusBox: { x: 286, y: 150, w: 88, h: 72 } },
    { id: 'glassware-shelf', focusBox: { x: 226, y: 142, w: 54, h: 80 } },
  ],
  'everyday-kiosk': [
    { id: 'touch-screen', focusBox: { x: 128, y: 36, w: 144, h: 98 } },
    { id: 'card-slot', focusBox: { x: 286, y: 42, w: 84, h: 68 } },
    { id: 'barcode-scanner', focusBox: { x: 30, y: 44, w: 82, h: 76 } },
    { id: 'cash-acceptor', focusBox: { x: 286, y: 124, w: 84, h: 64 } },
    { id: 'dispense-tray', focusBox: { x: 128, y: 164, w: 144, h: 58 } },
    { id: 'receipt-chute', focusBox: { x: 30, y: 134, w: 82, h: 68 } },
    { id: 'help-button', focusBox: { x: 170, y: 136, w: 60, h: 28 } },
  ],
};

const VALID_SCENE_IDS = new Set<string>(Object.keys(SCENE_ZONES));
const VALID_ACTIONS = new Set<HighlightAction>(['pulse', 'glow', 'arrow', 'badge']);
const VALID_SVG_TAGS = new Set<SafeSvgTag>([
  'rect',
  'circle',
  'ellipse',
  'line',
  'polygon',
  'polyline',
  'path',
  'g',
]);

const UNSAFE_STRING_PATTERN =
  /(javascript:|data:|url\s*\(|<\s*script|<\s*foreignobject|on[a-z]+\s*=|<\s*\/?\s*[a-z])/i;

function isSafeString(value: unknown, maxLen = 400): value is string {
  if (typeof value !== 'string') return false;
  if (value.length === 0 || value.length > maxLen) return false;
  return !UNSAFE_STRING_PATTERN.test(value);
}

function isSafeColor(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === 'none' || trimmed === 'currentColor') return true;
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return true;
  if (/^(rgb|rgba|hsl|hsla)\([0-9.,%\s]+\)$/.test(trimmed)) return true;
  return /^[a-zA-Z]{3,20}$/.test(trimmed);
}

function isFiniteNum(value: unknown, min = -2000, max = 2000): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function sanitizeSvgElement(
  raw: unknown,
  depth: number,
  counter: { count: number },
  zoneIds: Set<string>,
): SafeSvgElement | null {
  if (!raw || typeof raw !== 'object' || depth > 3 || counter.count >= 80) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.tag !== 'string' || !VALID_SVG_TAGS.has(obj.tag as SafeSvgTag)) return null;

  counter.count += 1;
  const el: SafeSvgElement = { tag: obj.tag as SafeSvgTag };

  if (typeof obj.zoneId === 'string' && /^[a-z0-9-]{2,40}$/i.test(obj.zoneId)) {
    el.zoneId = obj.zoneId;
    zoneIds.add(obj.zoneId);
  }

  const numericKeys: (keyof SafeSvgElement)[] = [
    'x',
    'y',
    'width',
    'height',
    'rx',
    'ry',
    'cx',
    'cy',
    'r',
    'x1',
    'y1',
    'x2',
    'y2',
    'strokeWidth',
    'opacity',
  ];
  for (const key of numericKeys) {
    const val = obj[key];
    if (val !== undefined) {
      if (!isFiniteNum(val)) return null;
      (el as unknown as Record<string, unknown>)[key] = val;
    }
  }

  if (obj.fill !== undefined) {
    if (!isSafeColor(obj.fill)) return null;
    el.fill = obj.fill;
  }
  if (obj.stroke !== undefined) {
    if (!isSafeColor(obj.stroke)) return null;
    el.stroke = obj.stroke;
  }
  if (obj.d !== undefined) {
    if (!isSafeString(obj.d, 1200) || !/^[mMlLhHvVcCsSqQtTaAzZ0-9.,\s+-]+$/.test(obj.d)) {
      return null;
    }
    el.d = obj.d;
  }
  if (obj.points !== undefined) {
    if (!isSafeString(obj.points, 500) || !/^[0-9.,\s-]+$/.test(obj.points)) {
      return null;
    }
    el.points = obj.points;
  }
  if (obj.strokeDasharray !== undefined) {
    if (!isSafeString(obj.strokeDasharray, 40) || !/^[0-9.,\s]+$/.test(obj.strokeDasharray)) {
      return null;
    }
    el.strokeDasharray = obj.strokeDasharray;
  }
  if (obj.transform !== undefined) {
    if (
      !isSafeString(obj.transform, 120) ||
      !/^(translate|rotate|scale)\([0-9.,\s-]+\)(\s+(translate|rotate|scale)\([0-9.,\s-]+\))*$/.test(
        obj.transform.trim(),
      )
    ) {
      return null;
    }
    el.transform = obj.transform.trim();
  }
  if (
    obj.strokeLinecap === 'butt' ||
    obj.strokeLinecap === 'round' ||
    obj.strokeLinecap === 'square'
  ) {
    el.strokeLinecap = obj.strokeLinecap;
  }
  if (
    obj.strokeLinejoin === 'miter' ||
    obj.strokeLinejoin === 'round' ||
    obj.strokeLinejoin === 'bevel'
  ) {
    el.strokeLinejoin = obj.strokeLinejoin;
  }

  if (Array.isArray(obj.children)) {
    const children: SafeSvgElement[] = [];
    for (const child of obj.children) {
      const cleanChild = sanitizeSvgElement(child, depth + 1, counter, zoneIds);
      if (cleanChild) children.push(cleanChild);
    }
    if (children.length > 0) el.children = children;
  }

  return el;
}

function sanitizeCustomSvg(
  raw: unknown,
): { spec: CustomSvgSceneSpec; zoneIds: Set<string> } | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.elements) || obj.elements.length === 0) return null;

  const counter = { count: 0 };
  const zoneIds = new Set<string>();
  const elements: SafeSvgElement[] = [];

  for (const rawEl of obj.elements) {
    const clean = sanitizeSvgElement(rawEl, 0, counter, zoneIds);
    if (clean) elements.push(clean);
  }
  if (elements.length === 0) return null;

  const spec: CustomSvgSceneSpec = {
    viewBox:
      typeof obj.viewBox === 'string' && /^\d+\s+\d+\s+\d+\s+\d+$/.test(obj.viewBox.trim())
        ? obj.viewBox.trim()
        : '0 0 400 250',
    background: isSafeColor(obj.background) ? obj.background : '#f8fafc',
    elements,
  };

  return { spec, zoneIds };
}

function sanitizeFocusBox(raw: unknown): FocusBox | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const box = raw as Record<string, unknown>;
  if (
    isFiniteNum(box.x, 0, 400) &&
    isFiniteNum(box.y, 0, 250) &&
    isFiniteNum(box.w, 8, 400) &&
    isFiniteNum(box.h, 8, 250)
  ) {
    return { x: box.x, y: box.y, w: box.w, h: box.h };
  }
  return undefined;
}

export function validateSceneMetadata(raw: unknown): ListenRepeatSceneMetadata | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.sceneId !== 'string') return null;
  const isCustom = obj.sceneId === 'custom';
  if (!isCustom && !VALID_SCENE_IDS.has(obj.sceneId)) return null;

  if (!isSafeString(obj.theme, 80) || !isSafeString(obj.title, 120)) return null;
  if (!Array.isArray(obj.sentenceHighlights) || obj.sentenceHighlights.length === 0) return null;

  let customResult: { spec: CustomSvgSceneSpec; zoneIds: Set<string> } | null = null;
  if (isCustom) {
    customResult = sanitizeCustomSvg(obj.customSvg);
    if (!customResult) return null;
  }

  const validZoneIds = isCustom
    ? customResult!.zoneIds
    : new Set(SCENE_ZONES[obj.sceneId as SceneTemplateId].map((z) => z.id));

  const sentenceHighlights: SentenceHighlight[] = [];
  for (const rawH of obj.sentenceHighlights.slice(0, 12)) {
    if (!rawH || typeof rawH !== 'object') return null;
    const h = rawH as Record<string, unknown>;
    if (typeof h.zoneId !== 'string' || !/^[a-z0-9-]{2,40}$/i.test(h.zoneId)) return null;
    const focusBox = sanitizeFocusBox(h.focusBox);
    if (!validZoneIds.has(h.zoneId) && !(isCustom && focusBox)) {
      return null;
    }
    const action: HighlightAction =
      typeof h.action === 'string' && VALID_ACTIONS.has(h.action as HighlightAction)
        ? (h.action as HighlightAction)
        : 'glow';
    sentenceHighlights.push({
      zoneId: h.zoneId,
      action,
      ...(focusBox ? { focusBox } : {}),
    });
  }

  if (sentenceHighlights.length === 0) return null;

  return {
    sceneId: obj.sceneId as SceneTemplateId | 'custom',
    theme: obj.theme.trim(),
    title: obj.title.trim(),
    ...(customResult ? { customSvg: customResult.spec } : {}),
    sentenceHighlights,
  };
}

const KEYWORD_SCENE_MAP: Array<{ pattern: RegExp; sceneId: SceneTemplateId; theme: string }> = [
  { pattern: /coffee|espresso|brewer|drip tray|reservoir/i, sceneId: 'coffee-machine', theme: 'Household Appliances' },
  { pattern: /kitchen|cook|recipe|oven|stove|bowl|chop/i, sceneId: 'kitchen-prep', theme: 'Cooking & Food Preparation' },
  { pattern: /train|bus|subway|station|platform|ticket|fare|shuttle/i, sceneId: 'transit-station', theme: 'Public Transportation' },
  { pattern: /museum|gallery|exhibit|sculpture|painting|tour/i, sceneId: 'museum-gallery', theme: 'Museums & Tourism' },
  { pattern: /gym|sport|court|track|fitness|locker|swim|recreation/i, sceneId: 'sports-complex', theme: 'Sports & Recreation' },
  { pattern: /shop|store|refund|receipt|customer|counter|return/i, sceneId: 'customer-service', theme: 'Shopping & Customer Service' },
  { pattern: /library|book|stack|librarian|study|checkout/i, sceneId: 'library-floor', theme: 'Library Facilities' },
  { pattern: /community|volunteer|garden|workshop|neighborhood/i, sceneId: 'community-center', theme: 'Community Activities' },
  { pattern: /campus|advisor|id card|housing|mailroom|helpdesk/i, sceneId: 'campus-services', theme: 'Campus Services' },
  { pattern: /music|studio|microphone|rehearsal|piano|audio/i, sceneId: 'music-studio', theme: 'Arts & Music' },
  { pattern: /safety|helmet|hard hat|warehouse|extinguisher|exit|workplace/i, sceneId: 'workplace-safety', theme: 'Workplace Procedures' },
  { pattern: /lab|biology|chemistry|microscope|fume|centrifuge|pipette/i, sceneId: 'lab-equipment', theme: 'Equipment Demonstrations' },
  { pattern: /kiosk|atm|scanner|touch screen|self-service|vending/i, sceneId: 'everyday-kiosk', theme: 'Everyday Instructions' },
];

export function inferFallbackScene(
  topic?: string,
  title?: string,
  sentences?: string[],
): ListenRepeatSceneMetadata {
  const combined = `${topic || ''} ${title || ''} ${(sentences || []).join(' ')}`;
  const match =
    KEYWORD_SCENE_MAP.find((entry) => entry.pattern.test(combined)) ||
    KEYWORD_SCENE_MAP[KEYWORD_SCENE_MAP.length - 1];

  const zones = SCENE_ZONES[match.sceneId];
  const count = Math.max(7, sentences?.length || 7);
  const highlights: SentenceHighlight[] = Array.from({ length: count }, (_, idx) => ({
    zoneId: zones[idx % zones.length].id,
    action: idx % 2 === 0 ? 'glow' : 'pulse',
  }));

  return {
    sceneId: match.sceneId,
    theme: match.theme,
    title: title || match.theme,
    sentenceHighlights: highlights,
  };
}
