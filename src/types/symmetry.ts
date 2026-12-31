export type StudioMode =
  | 'sketch'
  | 'vector'
  | 'pixel'
  | 'retouch'
  | 'layout'
  | 'create'
  | 'typography'
  | 'slice';

export type SymmetryGuide = 'none' | 'vertical' | 'horizontal' | 'quad';

export type HomeTab = 'docs' | 'learn' | 'templates';

export type ToolId =
  | 'move'
  | 'artboard'
  | 'frame'
  | 'node'
  | 'pointTransform'
  | 'corner'
  | 'contour'
  | 'pen'
  | 'rect'
  | 'ellipse'
  | 'star'
  | 'brush'
  | 'pencil'
  | 'knife'
  | 'blend'
  | 'transparency'
  | 'floodFill'
  | 'width'
  | 'gradient'
  | 'table'
  | 'builder'
  | 'eraser'
  | 'selBrush'
  | 'marquee'
  | 'lasso'
  | 'mixerBrush'
  | 'inpaint'
  | 'cloneStamp'
  | 'patch'
  | 'healing'
  | 'dodge'
  | 'burn'
  | 'sponge'
  | 'meshWarp'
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
  | 'create'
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
  | 'slice'
  | 'masterPages'
  | 'export';

export type ThemeMode = 'dark' | 'light';

export interface GlassSettings {
  enabled?: boolean; // true = Liquid Glass, false = Flat UI (Solid White / Black)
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
  enabled: true,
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
  // v3.0 Pixel Adjustments: Levels, Curves, HSL Lightness, Sharpen
  levelsBlack?: number; // 0..60
  levelsGamma?: number; // 50..180 (100 = neutral)
  levelsWhite?: number; // 180..255
  curvesMid?: number; // -50..50
  lightness?: number; // -50..50
  sharpen?: number; // 0..100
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
  skewX?: number; // v3.0 Perspective / Mesh Warp degrees
  skewY?: number;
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
  // Optional SVG Multi-Stop Linear / Radial Gradient Fill (Gradient Tool)
  fillGradient?: {
    type?: 'linear' | 'radial';
    angle: number;
    from: string;
    to: string;
    stops?: { color: string; offset: number; opacity?: number }[];
  };
  // v3.6 Transparency Gradient Mode (SVG linear mask)
  opacityGradient?: { enabled: boolean; angle: number; startOpacity: number; endOpacity: number };
  // v3.6 Picture Frame Clip Shape (for image/pixel layers)
  clipFrame?: 'rect' | 'ellipse' | 'star';
  // Pixel layer data (SVG image href dataURL)
  imageData?: string;
  // Custom imported stamp-tip brush rendering metadata
  brushTip?: string;
  brushSpacing?: number;
  // Guide indicator (dotted outline)
  isGuide?: boolean;
}

export type LayerNode = BaseLayer;

export interface MasterPage {
  id: string;
  name: string;
  showHeader: boolean;
  headerText: string;
  showFooter: boolean;
  footerText: string;
  showMarginFrame: boolean;
  showColumns: number; // 0, 2, 3, 4
  accentColor: string;
}

export type BillingProvider = 'upi_direct' | 'razorpay' | 'stripe' | 'apple_iap' | 'google_iap';

export interface UserProfile {
  signedIn: boolean;
  verified: boolean;
  name: string;
  email: string;
  authMethod: 'email' | 'google' | 'apple' | 'github';
  defaultDpi: 72 | 150 | 300 | 600;
  defaultColorSpace: 'RGB' | 'CMYK';
  pendingOtp?: string;
}

export interface BillingState {
  lifetimeActive: boolean;
  provider: BillingProvider;
  amountLabel: string;
  idempotencyKey: string;
  upiId?: string;
  utrRef?: string;
  lastReceiptId?: string;
  lastWebhookSig?: string;
  purchasedAt?: number;
}

export interface ArtboardPage {
  id: string;
  name: string;
  width: number;
  height: number;
  posX?: number;
  posY?: number;
  colorSpace: 'RGB' | 'CMYK';
  background: string;
  masterPageId?: string;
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
  masterPages?: MasterPage[];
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
