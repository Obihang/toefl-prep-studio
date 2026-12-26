export type SceneTemplateId =
  | 'coffee-machine'
  | 'kitchen-prep'
  | 'transit-station'
  | 'museum-gallery'
  | 'sports-complex'
  | 'customer-service'
  | 'library-floor'
  | 'community-center'
  | 'campus-services'
  | 'music-studio'
  | 'workplace-safety'
  | 'lab-equipment'
  | 'everyday-kiosk';

export type HighlightAction = 'pulse' | 'glow' | 'arrow' | 'badge';

export interface FocusBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type SafeSvgTag =
  | 'rect'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'polygon'
  | 'polyline'
  | 'path'
  | 'g';

export interface SafeSvgElement {
  tag: SafeSvgTag;
  zoneId?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rx?: number;
  ry?: number;
  cx?: number;
  cy?: number;
  r?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: string;
  d?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'butt' | 'round' | 'square';
  strokeLinejoin?: 'miter' | 'round' | 'bevel';
  strokeDasharray?: string;
  opacity?: number;
  transform?: string;
  children?: SafeSvgElement[];
}

export interface CustomSvgSceneSpec {
  viewBox?: string;
  background?: string;
  elements: SafeSvgElement[];
}

export interface SentenceHighlight {
  zoneId: string;
  action: HighlightAction;
  focusBox?: FocusBox;
}

export interface ListenRepeatSceneMetadata {
  sceneId: SceneTemplateId | 'custom';
  theme: string;
  title: string;
  customSvg?: CustomSvgSceneSpec;
  sentenceHighlights: SentenceHighlight[];
}
