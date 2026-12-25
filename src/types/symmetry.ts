export type StudioMode = 'sketch' | 'vector' | 'pixel' | 'layout';

export type SymmetryGuide = 'none' | 'vertical' | 'horizontal' | 'quad';

export type HomeTab = 'docs' | 'learn' | 'templates';

export type ToolId =
  | 'move'
  | 'artboard'
  | 'node'
  | 'corner'
  | 'contour'
  | 'pen'
  | 'rect'
  | 'ellipse'
  | 'star'
  | 'brush'
  | 'pencil'
  | 'width'
  | 'gradient'
  | 'table'
  | 'builder'
  | 'eraser'
  | 'text'
  | 'textPath'
  | 'placeImage'
  | 'measure'
  | 'perspective'
  | 'crop'
  | 'zoom'
  | 'hand'
  | 'eyedropper';

export type InsertMode = 'top' | 'behind' | 'inside';

export type PanelId =
  | 'colour'
  | 'swatches'
  | 'stroke'
  | 'appearance'
  | 'typography'
  | 'brushes'
  | 'adjust'
  | 'layers'
  | 'fx'
  | 'assets'
  | 'history'
  | 'export';

export type ThemeMode = 'dark' | 'light';

export interface GlassSettings {
  lightAngle: number; // -180..180 deg, default -26
  lightIntensity: number; // 0..100 %, default 90
  refraction: number; // 0..100, default 100
  depth: number; // 0..100, default 80
  dispersion: number; // 0..100, default 0
  frost: number; // 0..60 px blur, default 6
  splay: number; // 0..100, default 34
  stroke: number; // 0..2 px, default 0
}

export const DEFAULT_GLASS: GlassSettings = {
  lightAngle: -41,
  lightIntensity: 12,
  refraction: 100,
  depth: 88,
  dispersion: 36,
  frost: 25,
  splay: 28,
  stroke: 0,
};

export type TextCase = 'none' | 'upper' | 'lower' | 'title';

export type BrushPresetId = 'ink' | 'pencil' | 'airbrush' | 'marker' | 'dashed' | 'glow' | 'custom';

export interface CustomBrush {
  id: string;
  name: string;
  size: number;
  opacity: number;
  flow: number;
  stabilizer?: number;
  blur: number;
  dashed: boolean;
  glow: boolean;
  spacing?: number; // 10..150 % of brush size
  tipImage?: string; // optional PNG/SVG/WebP dataURL stamp
}

export interface CustomFont {
  id: string;
  name: string;
  family: string;
  dataUrl: string;
}

export interface BrushSettings {
  preset: BrushPresetId;
  customBrushId?: string;
  size: number;
  opacity: number;
  flow: number;
  stabilizer: number; // 0..100
  dashed: boolean;
  blur: number;
  glow: boolean;
  spacing?: number;
  tipImage?: string;
}

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'difference';

export type LayerTagColor = 'none' | '#58EEFF' | '#4ade80' | '#38bdf8' | '#a78bfa' | '#facc15' | '#f43f5e';

export type LayerType =
  | 'group'
  | 'path'
  | 'rect'
  | 'ellipse'
  | 'star'
  | 'text'
  | 'textPath'
  | 'pixel';

export interface Point2D {
  x: number;
  y: number;
}

export interface LayerFx {
  shadowEnabled: boolean;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  shadowColor: string;
  glowEnabled: boolean;
  glowBlur: number;
  glowColor: string;
  blurEnabled: boolean;
  blurRadius: number;
  brightness?: number; // 50..150, default 100
  contrast?: number; // 50..150, default 100
  saturate?: number; // 0..200 (Vibrance/Sat), default 100
  hueRotate?: number; // -180..180, default 0
  sepia?: number; // 0..100, default 0
  grayscale?: number; // 0..100, default 0
  invert?: number; // 0..100, default 0
  // Color Balance (-50..+50)
  balRed?: number;
  balGreen?: number;
  balBlue?: number;
}

export interface StrokeStyle {
  color: string;
  width: number;
  cap: 'round' | 'butt' | 'square';
  join: 'round' | 'miter' | 'bevel';
  dashed: boolean;
}

export interface BaseLayer {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  noise: number; // 0..1
  blendMode: BlendMode;
  tagColor: LayerTagColor;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  flipX?: boolean;
  flipY?: boolean;
  fill: string; // hex or 'none'
  stroke: StrokeStyle;
  fx: LayerFx;
  expanded?: boolean; // for groups
  children?: LayerNode[];
  // Vector/Sketch points (normalized to artboard coordinates)
  points?: Point2D[];
  closed?: boolean;
  // Shape options
  cornerRadius?: number;
  starPoints?: number;
  starInnerRatio?: number;
  // Text & Curved Text-on-Path options
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  letterSpacing?: number;
  kerning?: number; // ‰ (-100..200)
  lineHeight?: number;
  leadingOverride?: number; // pt
  baselineShift?: number; // pt (-40..40)
  shearDeg?: number; // skewX deg (-45..45)
  scaleX?: number; // 50..200 %
  scaleY?: number; // 50..200 %
  scriptMode?: 'none' | 'super' | 'sub';
  noBreak?: boolean;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  paragraphStyle?: 'none' | 'heading' | 'editorial' | 'caption' | 'quote';
  indentFirst?: number;
  indentLeft?: number;
  indentRight?: number;
  spaceBefore?: number;
  spaceAfter?: number;
  spaceSameStyle?: boolean;
  sumSpaceBeforeAfter?: boolean;
  alignBaselineGrid?: boolean;
  modernLeading?: boolean;
  listStyle?: 'none' | 'bullet' | 'number';
  dropCap?: boolean;
  hyphenate?: boolean;
  italic?: boolean;
  underline?: boolean;
  underlineStyle?: 'none' | 'single' | 'double';
  underlineColor?: string;
  strikethrough?: boolean;
  strikeStyle?: 'none' | 'single' | 'double';
  strikeColor?: string;
  highlightColor?: string;
  textCase?: TextCase;
  arcRadius?: number;
  arcAngle?: number; // degrees span for curved text
  textOffset?: number; // 0..100 startOffset %
  // Optional SVG Linear Gradient Fill (Gradient Tool)
  fillGradient?: { angle: number; from: string; to: string };
  // Pixel layer data (SVG image href dataURL)
  imageData?: string;
  // Custom imported stamp-tip brush rendering metadata
  brushTip?: string;
  brushSpacing?: number;
  // Guide indicator (dotted outline)
  isGuide?: boolean;
}

export type LayerNode = BaseLayer;

export interface ArtboardPage {
  id: string;
  name: string;
  width: number;
  height: number;
  colorSpace: 'RGB' | 'CMYK';
  background: string;
  layers: LayerNode[];
}

export interface ArtboardDoc {
  id: string;
  title: string;
  width: number;
  height: number;
  colorSpace: 'RGB' | 'CMYK';
  background: string;
  updatedAt: number;
  layers: LayerNode[];
  swatches: string[];
  accentDot: string;
  artboards?: ArtboardPage[];
  activeArtboardId?: string;
}

export interface HistorySnapshot {
  id: string;
  label: string;
  timestamp: number;
  layers: LayerNode[];
  background: string;
}

export interface ViewportState {
  panX: number;
  panY: number;
  zoom: number;
  showGrid: boolean;
  showGuides: boolean;
  showBleed?: boolean;
  snapEnabled: boolean;
}

export interface FloatOffsets {
  topBar: Point2D;
  leftDock: Point2D;
  subBar: Point2D;
  rightDock: Point2D;
  drawer: Point2D;
}

export interface DrawerState {
  open: boolean;
  activePanel: PanelId;
  docked: boolean;
  offsetX: number;
  offsetY: number;
}

export const BLEND_MODES: { value: BlendMode; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'difference', label: 'Difference' },
];

export const TAG_COLORS: LayerTagColor[] = [
  'none',
  '#58EEFF',
  '#4ade80',
  '#38bdf8',
  '#a78bfa',
  '#facc15',
  '#f43f5e',
];

export const DEFAULT_FX: LayerFx = {
  shadowEnabled: false,
  shadowX: 0,
  shadowY: 8,
  shadowBlur: 18,
  shadowColor: 'rgba(0,0,0,0.55)',
  glowEnabled: false,
  glowBlur: 16,
  glowColor: '#58EEFF',
  blurEnabled: false,
  blurRadius: 4,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hueRotate: 0,
  sepia: 0,
  grayscale: 0,
  invert: 0,
  balRed: 0,
  balGreen: 0,
  balBlue: 0,
};

export const DEFAULT_STROKE: StrokeStyle = {
  color: '#ECE9DA',
  width: 4,
  cap: 'round',
  join: 'round',
  dashed: false,
};
