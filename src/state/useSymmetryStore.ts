import { create } from 'zustand';
import {
  DEFAULT_FX,
  DEFAULT_GLASS,
  DEFAULT_STROKE,
  type ArtboardDoc,
  type ArtboardPage,
  type BlendMode,
  type BrushSettings,
  type CustomBrush,
  type CustomFont,
  type DrawerState,
  type FloatOffsets,
  type GlassSettings,
  type HistorySnapshot,
  type HomeTab,
  type InsertMode,
  type LayerNode,
  type LayerTagColor,
  type MasterPage,
  type PanelId,
  type Point2D,
  type StudioMode,
  type SymmetryGuide,
  type ThemeMode,
  type ToolId,
  type UserProfile,
  type BillingState,
  type BillingProvider,
  type ViewportState,
} from '../types/symmetry';
import type { LanguageMode } from '../i18n/labels';
import { DEFAULT_PANTONES, type GlobalPantone } from '../types/pantone';
import type { ExportSlice, ImportJob } from '../types/io';
import { cloneLayers, uid } from './sampleData';

const STORAGE_KEY = 'symmetry-studio-docs-v4';
const THEME_KEY = 'symmetry-studio-theme-v2';
const ACCENT_KEY = 'symmetry-studio-accent-v3';
const GLASS_KEY = 'symmetry-studio-glass-v3';
const BRUSHES_KEY = 'symmetry-studio-brushes-v1';
const FONTS_KEY = 'symmetry-studio-fonts-v1';
const PANTONE_KEY = 'symmetry-studio-pantones-v1';
const LANG_KEY = 'symmetry-studio-lang-v3';
const PROFILE_KEY = 'symmetry-studio-profile-v3';
const BILLING_KEY = 'symmetry-studio-billing-v3';

function loadLang(): LanguageMode {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    if (raw === 'hi' || raw === 'en') return raw;
  } catch { /* ignore */ }
  return 'en';
}

const DEFAULT_PROFILE: UserProfile = {
  signedIn: false,
  verified: false,
  name: 'Guest Designer',
  email: '',
  authMethod: 'email',
  defaultDpi: 300,
  defaultColorSpace: 'RGB',
};

function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<UserProfile>) };
  } catch { /* ignore */ }
  return { ...DEFAULT_PROFILE };
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sym_idem_${crypto.randomUUID()}`;
  }
  return `sym_idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function loadBilling(): BillingState {
  try {
    const raw = localStorage.getItem(BILLING_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<BillingState>;
      return {
        lifetimeActive: Boolean(p.lifetimeActive),
        provider: p.provider || 'upi_direct',
        amountLabel: !p.amountLabel || p.amountLabel.includes('999') ? '₹499' : p.amountLabel,
        idempotencyKey: p.idempotencyKey || makeIdempotencyKey(),
        upiId: p.upiId || '',
        utrRef: p.utrRef || '',
        lastReceiptId: p.lastReceiptId,
        lastWebhookSig: p.lastWebhookSig,
        purchasedAt: p.purchasedAt,
      };
    }
  } catch { /* ignore */ }
  return {
    lifetimeActive: false,
    provider: 'upi_direct',
    amountLabel: '₹499',
    idempotencyKey: makeIdempotencyKey(),
    upiId: '',
    utrRef: '',
  };
}

function loadPantones(): GlobalPantone[] {
  try {
    const raw = localStorage.getItem(PANTONE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GlobalPantone[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* ignore */ }
  return DEFAULT_PANTONES;
}

function savePantones(list: GlobalPantone[]) {
  try { localStorage.setItem(PANTONE_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

export const ARTBOARD_GAP_X = 150;
export const ARTBOARD_GAP_Y = 170;

export type PositionedArtboard = ArtboardPage & { gx: number; gy: number };

export function computeBoardPositions(boards: ArtboardPage[]): PositionedArtboard[] {
  let cursorX = 0;
  return boards.map((b) => {
    const gx = typeof b.posX === 'number' ? b.posX : cursorX;
    const gy = typeof b.posY === 'number' ? b.posY : 0;
    cursorX = Math.max(cursorX, gx + b.width + ARTBOARD_GAP_X);
    return { ...b, gx, gy };
  });
}

export function getNextArtboardName(boards: ArtboardPage[]): string {
  const used = new Set(boards.map((b) => b.name.trim().toLowerCase()));
  let n = 1;
  while (used.has(`artboard ${n}`)) n += 1;
  return `Artboard ${n}`;
}

function ensureDocArtboards(doc: ArtboardDoc): { artboards: ArtboardPage[]; activeArtboardId: string } {
  if (doc.artboards && doc.artboards.length > 0) {
    const activeId = doc.activeArtboardId && doc.artboards.some((a) => a.id === doc.activeArtboardId)
      ? doc.activeArtboardId
      : doc.artboards[0].id;
    return { artboards: doc.artboards, activeArtboardId: activeId };
  }
  const initial: ArtboardPage = {
    id: `${doc.id}_ab1`,
    name: 'Artboard 1',
    width: doc.width,
    height: doc.height,
    colorSpace: doc.colorSpace,
    background: doc.background,
    layers: cloneLayers(doc.layers),
  };
  return { artboards: [initial], activeArtboardId: initial.id };
}

export function injectGoogleFontLink(familyName: string) {
  if (typeof document === 'undefined') return;
  const clean = familyName.replace(/['"]/g, '').trim();
  const id = `sym-gf-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean).replace(/%20/g, '+')}:wght@300;400;500;600;700;800&display=swap`;
  document.head.appendChild(link);
}

export async function registerFontFace(font: CustomFont): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (font.dataUrl.startsWith('google:')) {
    injectGoogleFontLink(font.name);
    try { await document.fonts.load(`400 24px "${font.name}"`); } catch { /* ignore */ }
    return true;
  }
  if (typeof FontFace === 'undefined') return false;
  try {
    const face = new FontFace(font.name, `url(${font.dataUrl})`);
    const loaded = await face.load();
    document.fonts.add(loaded);
    return true;
  } catch {
    return false;
  }
}

function loadCustomBrushes(): CustomBrush[] {
  try {
    const raw = localStorage.getItem(BRUSHES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CustomBrush[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch { /* ignore */ }
  return [];
}

function saveCustomBrushes(brushes: CustomBrush[]) {
  try {
    localStorage.setItem(BRUSHES_KEY, JSON.stringify(brushes));
  } catch { /* ignore quota */ }
}

function loadCustomFonts(): CustomFont[] {
  try {
    const raw = localStorage.getItem(FONTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CustomFont[];
      if (Array.isArray(parsed)) {
        parsed.forEach((f) => { void registerFontFace(f); });
        return parsed;
      }
    }
  } catch { /* ignore */ }
  return [];
}

function saveCustomFonts(fonts: CustomFont[]) {
  try {
    localStorage.setItem(FONTS_KEY, JSON.stringify(fonts));
  } catch { /* ignore quota */ }
}

function applyGlassToRoot(g: GlassSettings) {
  const root = document.documentElement;
  const isGlass = g.enabled !== false;
  root.dataset.uiStyle = isGlass ? 'glass' : 'flat';
  const rad = ((g.lightAngle + 90) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const isLight = root.dataset.theme === 'light';
  const inten = g.lightIntensity / 100;
  const sat = Math.round(115 + g.refraction * 1.15);
  const con = (1 + g.refraction * 0.0005).toFixed(3);
  const bri = (isLight ? 1.0 + g.refraction * 0.0004 : 1.0 + g.refraction * 0.0009).toFixed(3);
  const blur = `${Math.max(0, Math.min(60, g.frost))}px`;
  const depthAlpha = ((g.depth / 100) * (isLight ? 0.18 : 0.58)).toFixed(3);
  const dispAlpha = ((g.dispersion / 100) * 0.42).toFixed(3);
  const splayAlpha = ((g.splay / 100) * (isLight ? 0.72 : 0.36)).toFixed(3);
  const specAlpha = (inten * (isLight ? 1.0 : 0.92)).toFixed(3);
  const gradAngle = Math.round(180 + g.lightAngle);

  root.style.setProperty('--sym-glass-angle', `${gradAngle}deg`);
  root.style.setProperty('--sym-glass-x', `${(dx * 2.2).toFixed(2)}px`);
  root.style.setProperty('--sym-glass-y', `${(dy * 2.2).toFixed(2)}px`);
  root.style.setProperty('--sym-glass-spec-tl', `rgba(255, 255, 255, ${specAlpha})`);
  root.style.setProperty('--sym-glass-depth', isLight ? `rgba(15, 23, 42, ${depthAlpha})` : `rgba(0, 0, 0, ${depthAlpha})`);
  root.style.setProperty('--sym-glass-splay', `rgba(255, 255, 255, ${splayAlpha})`);
  root.style.setProperty('--sym-glass-disp-cool', `rgba(88, 238, 255, ${dispAlpha})`);
  root.style.setProperty('--sym-glass-disp-warm', `rgba(255, 130, 95, ${(Number(dispAlpha) * 0.7).toFixed(3)})`);
  root.style.setProperty(
    '--sym-glass-filter-dock',
    isGlass ? `blur(${blur}) saturate(${sat}%) brightness(${bri}) contrast(${con})` : 'none'
  );
  root.style.setProperty(
    '--sym-glass-filter',
    isGlass ? `blur(${blur}) saturate(${sat}%) brightness(${bri}) contrast(${con})` : 'none'
  );
  root.style.setProperty('--sym-stroke-w', `${g.stroke}px`);
}

function loadGlass(): GlassSettings {
  try {
    const raw = localStorage.getItem(GLASS_KEY);
    if (raw) {
      const merged = { ...DEFAULT_GLASS, ...(JSON.parse(raw) as Partial<GlassSettings>) };
      applyGlassToRoot(merged);
      return merged;
    }
  } catch { /* ignore */ }
  applyGlassToRoot(DEFAULT_GLASS);
  return { ...DEFAULT_GLASS };
}

function applyAccentToRoot(hex: string) {
  const clean = hex.trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(clean)) return;
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const onPrimary = lum > 0.58 ? '#06141a' : '#ffffff';
  const root = document.documentElement;
  root.style.setProperty('--sym-primary', clean);
  root.style.setProperty('--sym-primary-hover', clean);
  root.style.setProperty('--sym-primary-soft', `rgba(${r}, ${g}, ${b}, 0.20)`);
  root.style.setProperty('--sym-primary-glow', `rgba(${r}, ${g}, ${b}, 0.45)`);
  root.style.setProperty('--sym-on-primary', onPrimary);
}

function loadAccent(): string {
  try {
    const saved = localStorage.getItem(ACCENT_KEY);
    if (saved && /^#[0-9a-fA-F]{6}$/.test(saved)) {
      applyAccentToRoot(saved);
      return saved;
    }
  } catch { /* ignore */ }
  applyAccentToRoot('#94FF9B');
  return '#94FF9B';
}

function loadTheme(): ThemeMode {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === 'light' || t === 'dark') {
      document.documentElement.dataset.theme = t;
      return t;
    }
  } catch {
    // ignore
  }
  document.documentElement.dataset.theme = 'light';
  return 'light';
}

const DEFAULT_FLOATS: FloatOffsets = {
  topBar: { x: 0, y: 0 },
  leftDock: { x: 0, y: 0 },
  subBar: { x: 0, y: 0 },
  rightDock: { x: 0, y: 0 },
  drawer: { x: 0, y: 0 },
};

const DEFAULT_BRUSH: BrushSettings = {
  preset: 'ink',
  size: 4,
  opacity: 100,
  flow: 85,
  stabilizer: 35,
  dashed: false,
  blur: 0,
  glow: false,
};

function loadDocs(): ArtboardDoc[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ArtboardDoc[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore corrupted storage
  }
  // Clean empty Document Hub on first launch (no pre-loaded sample templates)
  return [];
}

function saveDocs(docs: ArtboardDoc[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // ignore quota errors
  }
}

// Recursive layer tree helpers
export function findLayerById(nodes: LayerNode[], id: string | null): LayerNode | null {
  if (!id) return null;
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children) {
      const found = findLayerById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function flattenLayers(nodes: LayerNode[]): LayerNode[] {
  const out: LayerNode[] = [];
  for (const n of nodes) {
    out.push(n);
    if (n.children) out.push(...flattenLayers(n.children));
  }
  return out;
}

function mapLayerTree(nodes: LayerNode[], id: string, fn: (n: LayerNode) => LayerNode): LayerNode[] {
  return nodes.map((node) => {
    if (node.id === id) return fn(node);
    if (node.children) {
      return { ...node, children: mapLayerTree(node.children, id, fn) };
    }
    return node;
  });
}

function removeFromTree(nodes: LayerNode[], id: string): { next: LayerNode[]; removed: LayerNode | null } {
  let removed: LayerNode | null = null;
  const next: LayerNode[] = [];
  for (const node of nodes) {
    if (node.id === id) {
      removed = node;
      continue;
    }
    if (node.children) {
      const res = removeFromTree(node.children, id);
      if (res.removed) removed = res.removed;
      next.push({ ...node, children: res.next });
    } else {
      next.push(node);
    }
  }
  return { next, removed };
}

function duplicateInTree(nodes: LayerNode[], id: string): { next: LayerNode[]; newId: string | null } {
  let newId: string | null = null;
  const cloneWithIds = (n: LayerNode): LayerNode => {
    const idCopy = uid(n.type === 'group' ? 'grp' : 'lyr');
    return {
      ...cloneLayers([n])[0],
      id: idCopy,
      name: `${n.name} Copy`,
      x: n.x + (n.type === 'group' ? 0 : 28),
      y: n.y + (n.type === 'group' ? 0 : 28),
      children: n.children ? n.children.map(cloneWithIds) : undefined,
    };
  };
  const next: LayerNode[] = [];
  for (const node of nodes) {
    next.push(node);
    if (node.id === id) {
      const dup = cloneWithIds(node);
      newId = dup.id;
      next.push(dup);
    } else if (node.children) {
      const res = duplicateInTree(node.children, id);
      if (res.newId) {
        newId = res.newId;
        next[next.length - 1] = { ...node, children: res.next };
      }
    }
  }
  return { next, newId };
}

function reorderSibling(nodes: LayerNode[], id: string, dir: 'up' | 'down' | 'front' | 'back'): LayerNode[] {
  const idx = nodes.findIndex((n) => n.id === id);
  if (idx !== -1) {
    const copy = [...nodes];
    const [item] = copy.splice(idx, 1);
    if (dir === 'front') copy.push(item);
    else if (dir === 'back') copy.unshift(item);
    else if (dir === 'up') copy.splice(Math.min(copy.length, idx + 1), 0, item);
    else copy.splice(Math.max(0, idx - 1), 0, item);
    return copy;
  }
  return nodes.map((n) =>
    n.children ? { ...n, children: reorderSibling(n.children, id, dir) } : n
  );
}

interface SymmetryState {
  // Navigation & Theme
  view: 'home' | 'editor';
  homeTab: HomeTab;
  theme: ThemeMode;
  language: LanguageMode;
  accentColor: string;
  glass: GlassSettings;
  userProfile: UserProfile;
  billing: BillingState;
  profileOpen: boolean;
  refPanelOpen: boolean;
  docs: ArtboardDoc[];
  activeDocId: string | null;

  // Editor mode & tools
  mode: StudioMode;
  activeTool: ToolId;
  insertMode: InsertMode;
  symmetryGuide: SymmetryGuide;
  selectedLayerId: string | null;
  selectedLayerIds: string[];
  activeColorTarget: 'fill' | 'stroke';
  primaryColor: string;
  strokeColor: string;
  strokeWidth: number;
  brushOpacity: number; // 0..100
  brushFlow: number; // 0..100
  brush: BrushSettings;
  customBrushes: CustomBrush[];
  customFonts: CustomFont[];
  globalPantones: GlobalPantone[];
  noiseAmount: number; // 0..100
  shiftLocked: boolean;
  fullscreenUi: boolean;
  quickColours: string[];
  recentColours: string[];
  clipboard: LayerNode | null;
  colorDrag: { hex: string; x: number; y: number } | null;

  // Panels, overlays, draggable floats & viewport
  drawer: DrawerState;
  floats: FloatOffsets;
  viewport: ViewportState;
  helpOpen: boolean;
  settingsOpen: boolean;
  newDocOpen: boolean;
  exportModalOpen: boolean;
  pendingImport: ImportJob | null;
  confirmDelete: { kind: 'layer' | 'layers' | 'artboard'; id: string; ids?: string[]; name: string } | null;
  exportSlices: ExportSlice[];
  toast: string | null;

  // History per active doc
  history: HistorySnapshot[];
  historyIndex: number;

  // Actions
  setHomeTab: (tab: HomeTab) => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (lang: LanguageMode) => void;
  setProfileOpen: (v: boolean) => void;
  setRefPanelOpen: (v: boolean) => void;
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  startOtpSignIn: (email: string, name?: string, method?: UserProfile['authMethod']) => string;
  verifyOtpCode: (code: string) => boolean;
  signOutProfile: () => void;
  setBillingProvider: (provider: BillingProvider) => void;
  updateBillingMeta: (patch: Partial<Pick<BillingState, 'upiId' | 'utrRef'>>) => void;
  regenerateIdempotencyKey: () => void;
  completeLifetimePurchase: () => { ok: boolean; duplicate?: boolean; receiptId?: string };
  setAccentColor: (hex: string) => void;
  setGlass: (patch: Partial<GlassSettings>) => void;
  resetGlass: () => void;
  resizeArtboard: (width: number, height: number) => void;
  setDocColorSpace: (cs: 'RGB' | 'CMYK') => void;
  addArtboardPage: (opts: { name?: string; width: number; height: number; background: string; colorSpace: 'RGB' | 'CMYK'; insertAfterId?: string; placement?: 'right' | 'bottom'; anchorId?: string; posX?: number; posY?: number }) => void;
  updateArtboardPageMeta: (pageId: string, patch: Partial<Pick<ArtboardPage, 'name' | 'width' | 'height' | 'background' | 'colorSpace'>>) => void;
  moveArtboardOrder: (pageId: string, dir: 'up' | 'down') => void;
  reorderArtboard: (fromId: string, toId: string) => void;
  selectLayerOnArtboard: (artboardId: string, layerId: string | null, additive?: boolean) => void;
  duplicateActiveArtboardPage: () => void;
  switchArtboardPage: (pageId: string) => void;
  deleteArtboardPage: (pageId: string) => void;
  requestDeleteLayer: (id: string) => void;
  requestDeleteSelectedLayers: () => void;
  requestDeleteArtboard: (pageId: string) => void;
  cancelConfirmDelete: () => void;
  confirmDeleteAction: () => void;
  addMasterPage: (name?: string) => void;
  updateMasterPage: (id: string, patch: Partial<MasterPage>) => void;
  deleteMasterPage: (id: string) => void;
  assignMasterPageToActive: (masterId: string | undefined) => void;
  convertArtboardsToSlices: () => void;
  knifeSplitSelectedLayer: () => void;
  blendLayersAction: () => void;
  addGlobalPantone: (code: string, hex: string) => void;
  updateGlobalPantone: (id: string, newHex: string) => void;
  deleteGlobalPantone: (id: string) => void;
  openDocument: (id: string) => void;
  closeToHome: () => void;
  createDocument: (opts: { title: string; width: number; height: number; background: string; colorSpace?: 'RGB' | 'CMYK'; initialBoards?: number; withCurvedText?: boolean }) => void;
  duplicateDocument: (id: string) => void;
  deleteDocument: (id: string) => void;
  importDocumentJson: (jsonText: string) => boolean;
  importImageLayer: (dataUrl: string, name: string, naturalW: number, naturalH: number) => void;

  setMode: (mode: StudioMode) => void;
  setTool: (tool: ToolId) => void;
  setInsertMode: (mode: InsertMode) => void;
  setSymmetryGuide: (guide: SymmetryGuide) => void;
  toggleTextCurve: (layerId: string) => void;
  applyBooleanOp: (op: 'add' | 'subtract' | 'intersect' | 'xor' | 'divide') => void;
  alignSelectedLayer: (dir: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => void;
  flipSelectedLayer: (axis: 'x' | 'y') => void;
  setSelectedLayer: (id: string | null) => void;
  setSelectedLayers: (ids: string[]) => void;
  toggleLayerSelection: (id: string) => void;
  setActiveColorTarget: (target: 'fill' | 'stroke') => void;
  applyColor: (hex: string, target?: 'fill' | 'stroke', commitHistory?: boolean) => void;
  swapFillStroke: () => void;
  setStrokeWidth: (w: number) => void;
  setBrushOpacity: (v: number) => void;
  setBrushFlow: (v: number) => void;
  setBrush: (patch: Partial<BrushSettings>) => void;
  addCustomBrush: (brush: CustomBrush) => void;
  deleteCustomBrush: (id: string) => void;
  addCustomFont: (font: CustomFont) => void;
  deleteCustomFont: (id: string) => void;
  setNoiseAmount: (v: number) => void;
  toggleShiftLock: () => void;
  toggleFullscreenUi: () => void;
  setFullscreenUi: (v: boolean) => void;
  addSwatch: (hex: string) => void;
  clearRecentColours: () => void;

  // Procreate-style ColorDrop & Clipboard
  startColorDrag: (hex: string, x: number, y: number) => void;
  moveColorDrag: (x: number, y: number) => void;
  dropColorOnTarget: (layerId: string | null, isArtboard: boolean) => void;
  cancelColorDrag: () => void;
  copySelectedLayer: () => void;
  cutSelectedLayer: () => void;
  pasteClipboardLayer: () => void;

  // Drawer, floats & viewport
  togglePanel: (panel: PanelId) => void;
  openPanel: (panel: PanelId) => void;
  closeDrawer: () => void;
  toggleDrawerDocked: () => void;
  setDrawerOffset: (x: number, y: number) => void;
  setFloatOffset: (key: keyof FloatOffsets, pos: Point2D) => void;
  resetFloats: () => void;
  setViewport: (patch: Partial<ViewportState>) => void;
  resetViewport: (fitZoom?: number) => void;

  // Modals & toast
  setHelpOpen: (v: boolean) => void;
  setSettingsOpen: (v: boolean) => void;
  setNewDocOpen: (v: boolean) => void;
  setExportModalOpen: (v: boolean) => void;
  setPendingImport: (job: ImportJob | null) => void;
  updatePendingImport: (patch: Partial<ImportJob>) => void;
  createDocumentFromImport: (docPatch: Partial<ArtboardDoc>, fallbackTitle: string) => void;
  addExportSlice: (slice: Omit<ExportSlice, 'id' | 'enabled'>) => void;
  updateExportSlice: (id: string, patch: Partial<ExportSlice>) => void;
  deleteExportSlice: (id: string) => void;
  showToast: (msg: string) => void;

  // Layer actions
  addLayer: (layer: LayerNode, label?: string, select?: boolean) => void;
  addNewLayerOfType: (type: 'path' | 'rect' | 'ellipse' | 'star' | 'text' | 'textPath' | 'pixel' | 'group') => void;
  updateLayer: (id: string, patch: Partial<LayerNode>, recordHistory?: boolean, label?: string) => void;
  batchUpdateLayers: (patches: Record<string, Partial<LayerNode>>, recordHistory?: boolean, label?: string) => void;
  commitHistorySnapshot: (label: string) => void;
  groupSelectedLayer: () => void;
  groupLayers: (ids: string[], label?: string) => void;
  duplicateLayer: (id: string) => void;
  duplicateSelectedLayers: () => void;
  deleteLayer: (id: string) => void;
  deleteLayers: (ids: string[]) => void;
  moveLayerOrder: (id: string, dir: 'up' | 'down' | 'front' | 'back') => void;
  reorderLayerTopLevel: (fromId: string, toId: string) => void;
  cycleLayerTag: (id: string) => void;
  setLayerBlendMode: (id: string, mode: BlendMode) => void;
  setArtboardBackground: (bg: string) => void;
  renameDocument: (title: string) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;
  jumpToHistory: (idx: number) => void;
}

const initialDocs = loadDocs();

export const useSymmetryStore = create<SymmetryState>((set, get) => {
  const pushDocUpdate = (
    docId: string,
    updater: (doc: ArtboardDoc) => ArtboardDoc,
    historyLabel?: string,
    selectId?: string | null
  ) => {
    const state = get();
    const docs = state.docs.map((d) => (d.id === docId ? { ...updater(d), updatedAt: Date.now() } : d));
    saveDocs(docs);
    const updatedDoc = docs.find((d) => d.id === docId);

    if (historyLabel && updatedDoc) {
      const baseHistory = state.history.slice(0, state.historyIndex + 1);
      const nextSnap: HistorySnapshot = {
        id: uid('hist'),
        label: historyLabel,
        timestamp: Date.now(),
        layers: cloneLayers(updatedDoc.layers),
        background: updatedDoc.background,
      };
      const trimmed = [...baseHistory, nextSnap].slice(-40);
      set({
        docs,
        history: trimmed,
        historyIndex: trimmed.length - 1,
        ...(selectId !== undefined ? { selectedLayerId: selectId, selectedLayerIds: selectId ? [selectId] : [] } : {}),
      });
    } else {
      set({
        docs,
        ...(selectId !== undefined ? { selectedLayerId: selectId, selectedLayerIds: selectId ? [selectId] : [] } : {}),
      });
    }
  };

  let toastTimer: number | undefined;

  return {
    view: 'home',
    homeTab: 'docs',
    theme: loadTheme(),
    language: loadLang(),
    accentColor: loadAccent(),
    glass: loadGlass(),
    userProfile: loadProfile(),
    billing: loadBilling(),
    profileOpen: false,
    refPanelOpen: false,
    docs: initialDocs,
    activeDocId: initialDocs[0]?.id ?? null,

    mode: 'sketch',
    activeTool: 'move',
    insertMode: 'top',
    symmetryGuide: 'none',
    selectedLayerId: null,
    selectedLayerIds: [],
    activeColorTarget: 'fill',
    primaryColor: '#94FF9B',
    strokeColor: '#ECE9DA',
    strokeWidth: 4,
    brushOpacity: 100,
    brushFlow: 85,
    brush: { ...DEFAULT_BRUSH },
    customBrushes: loadCustomBrushes(),
    customFonts: loadCustomFonts(),
    globalPantones: loadPantones(),
    noiseAmount: 0,
    shiftLocked: false,
    fullscreenUi: false,
    quickColours: ['none', '#0d1117', '#6b7280', '#ECE9DA', '#94FF9B'],
    recentColours: ['#94FF9B', '#ECE9DA', '#38bdf8', '#4ade80', '#facc15'],
    clipboard: null,
    colorDrag: null,

    drawer: {
      open: true,
      activePanel: 'layers',
      docked: false,
      offsetX: 0,
      offsetY: 0,
    },
    floats: {
      topBar: { ...DEFAULT_FLOATS.topBar },
      leftDock: { ...DEFAULT_FLOATS.leftDock },
      subBar: { ...DEFAULT_FLOATS.subBar },
      rightDock: { ...DEFAULT_FLOATS.rightDock },
      drawer: { ...DEFAULT_FLOATS.drawer },
    },
    viewport: {
      panX: -32,
      panY: 18,
      zoom: 0.56,
      showGrid: false,
      showGuides: true,
      snapEnabled: true,
    },
    helpOpen: false,
    settingsOpen: false,
    newDocOpen: false,
    exportModalOpen: false,
    pendingImport: null,
    confirmDelete: null,
    exportSlices: [],
    toast: null,

    history: [],
    historyIndex: -1,

    setHomeTab: (tab) => set({ homeTab: tab }),

    setTheme: (theme) => {
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
      applyGlassToRoot(get().glass);
      set({ theme });
    },

    toggleTheme: () => {
      const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
      applyGlassToRoot(get().glass);
      set({ theme: next });
    },

    setGlass: (patch) => {
      const next = { ...get().glass, ...patch };
      applyGlassToRoot(next);
      try { localStorage.setItem(GLASS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ glass: next });
    },

    resetGlass: () => {
      applyGlassToRoot(DEFAULT_GLASS);
      try { localStorage.setItem(GLASS_KEY, JSON.stringify(DEFAULT_GLASS)); } catch { /* ignore */ }
      set({ glass: { ...DEFAULT_GLASS } });
      get().showToast('Glass effect reset to default');
    },

    setAccentColor: (hex) => {
      if (!/^#[0-9a-fA-F]{6}$/.test(hex.trim())) return;
      const upper = hex.trim().toUpperCase();
      applyAccentToRoot(upper);
      try { localStorage.setItem(ACCENT_KEY, upper); } catch { /* ignore */ }
      set({ accentColor: upper });
    },

    resizeArtboard: (width, height) => {
      const docId = get().activeDocId;
      if (!docId) return;
      const w = Math.max(200, Math.min(4096, Math.round(width)));
      const h = Math.max(200, Math.min(4096, Math.round(height)));
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        return {
          ...d,
          width: w,
          height: h,
          artboards: ensured.artboards.map((a) => (a.id === ensured.activeArtboardId ? { ...a, width: w, height: h } : a)),
          activeArtboardId: ensured.activeArtboardId,
        };
      }, `Resize Artboard ${w}×${h}`);
      get().showToast(`Artboard resized to ${w}×${h}px`);
    },

    setDocColorSpace: (colorSpace) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        return {
          ...d,
          colorSpace,
          artboards: ensured.artboards.map((a) => (a.id === ensured.activeArtboardId ? { ...a, colorSpace } : a)),
          activeArtboardId: ensured.activeArtboardId,
        };
      });
      get().showToast(`Color Space switched to ${colorSpace}${colorSpace === 'CMYK' ? ' (Print Soft-Proof)' : ''}`);
    },

    addArtboardPage: ({ name, width, height, background, colorSpace, insertAfterId, placement, anchorId, posX: explicitX, posY: explicitY }) => {
      const docId = get().activeDocId;
      if (!docId) return;
      const w = Math.max(80, Math.min(4096, Math.round(width)));
      const h = Math.max(80, Math.min(4096, Math.round(height)));
      const newPageId = uid('ab');
      let resolvedName = name?.trim() || '';
      pushDocUpdate(
        docId,
        (d) => {
          const ensured = ensureDocArtboards(d);
          // Snapshot current board edits before switching
          const saved = ensured.artboards.map((a) =>
            a.id === ensured.activeArtboardId
              ? { ...a, width: d.width, height: d.height, background: d.background, colorSpace: d.colorSpace, layers: cloneLayers(d.layers) }
              : a
          );
          const positioned = computeBoardPositions(saved);
          // Ensure every board locks in its current 2D coords
          const lockedBoards = positioned.map(({ gx, gy, ...rest }) => ({ ...rest, posX: gx, posY: gy }));
          const anchor = anchorId ? positioned.find((b) => b.id === anchorId) : undefined;
          let posX = 0;
          let posY = 0;
          if (typeof explicitX === 'number' && typeof explicitY === 'number') {
            posX = Math.round(explicitX);
            posY = Math.round(explicitY);
          } else if (anchor && placement === 'bottom') {
            posX = anchor.gx;
            posY = anchor.gy + anchor.height + ARTBOARD_GAP_Y;
            while (positioned.some((b) => Math.abs(b.gx - posX) < 40 && Math.abs(b.gy - posY) < 40)) {
              posY += h + ARTBOARD_GAP_Y;
            }
          } else if (anchor && placement === 'right') {
            posX = anchor.gx + anchor.width + ARTBOARD_GAP_X;
            posY = anchor.gy;
            while (positioned.some((b) => Math.abs(b.gx - posX) < 40 && Math.abs(b.gy - posY) < 40)) {
              posX += w + ARTBOARD_GAP_X;
            }
          } else {
            const maxRight = positioned.reduce((m, b) => Math.max(m, b.gx + b.width), -ARTBOARD_GAP_X);
            posX = maxRight + ARTBOARD_GAP_X;
            posY = anchor ? anchor.gy : 0;
          }

          resolvedName = name?.trim() || getNextArtboardName(saved);
          const nextPage: ArtboardPage = {
            id: newPageId,
            name: resolvedName,
            width: w,
            height: h,
            posX,
            posY,
            colorSpace,
            background,
            layers: [],
          };
          const nextBoards: ArtboardPage[] = [...lockedBoards];
          if (insertAfterId) {
            const afterIdx = nextBoards.findIndex((a) => a.id === insertAfterId);
            if (afterIdx >= 0) nextBoards.splice(afterIdx + 1, 0, nextPage);
            else nextBoards.push(nextPage);
          } else {
            nextBoards.push(nextPage);
          }
          return {
            ...d,
            width: w,
            height: h,
            background,
            colorSpace,
            layers: [],
            artboards: nextBoards,
            activeArtboardId: newPageId,
          };
        },
        `Add ${resolvedName || 'Artboard'}`,
        null
      );
      get().showToast(`Added ${resolvedName || 'Artboard'} (${w}×${h} · ${colorSpace})`);
    },

    updateArtboardPageMeta: (pageId, patch) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        const w = patch.width !== undefined ? Math.max(200, Math.min(4096, Math.round(patch.width))) : undefined;
        const h = patch.height !== undefined ? Math.max(200, Math.min(4096, Math.round(patch.height))) : undefined;
        const isActive = ensured.activeArtboardId === pageId;
        const nextBoards = ensured.artboards.map((a) => {
          if (a.id !== pageId) return a;
          return {
            ...a,
            ...(patch.name !== undefined ? { name: patch.name } : {}),
            ...(w !== undefined ? { width: w } : {}),
            ...(h !== undefined ? { height: h } : {}),
            ...(patch.background !== undefined ? { background: patch.background } : {}),
            ...(patch.colorSpace !== undefined ? { colorSpace: patch.colorSpace } : {}),
          };
        });
        return {
          ...d,
          ...(isActive && w !== undefined ? { width: w } : {}),
          ...(isActive && h !== undefined ? { height: h } : {}),
          ...(isActive && patch.background !== undefined ? { background: patch.background } : {}),
          ...(isActive && patch.colorSpace !== undefined ? { colorSpace: patch.colorSpace } : {}),
          artboards: nextBoards,
          activeArtboardId: ensured.activeArtboardId,
        };
      });
    },

    moveArtboardOrder: (pageId, dir) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        const idx = ensured.artboards.findIndex((a) => a.id === pageId);
        if (idx === -1) return d;
        const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= ensured.artboards.length) return d;
        const nextBoards = [...ensured.artboards];
        const [item] = nextBoards.splice(idx, 1);
        nextBoards.splice(targetIdx, 0, item);
        return { ...d, artboards: nextBoards, activeArtboardId: ensured.activeArtboardId };
      }, `Move Artboard ${dir === 'up' ? 'Up' : 'Down'}`);
    },

    reorderArtboard: (fromId, toId) => {
      const docId = get().activeDocId;
      if (!docId || fromId === toId) return;
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        const fromIdx = ensured.artboards.findIndex((a) => a.id === fromId);
        const toIdx = ensured.artboards.findIndex((a) => a.id === toId);
        if (fromIdx === -1 || toIdx === -1) return d;
        const nextBoards = [...ensured.artboards];
        const [moved] = nextBoards.splice(fromIdx, 1);
        nextBoards.splice(toIdx, 0, moved);
        return { ...d, artboards: nextBoards, activeArtboardId: ensured.activeArtboardId };
      }, 'Reorder Artboards');
    },

    selectLayerOnArtboard: (artboardId, layerId, additive = false) => {
      const docId = get().activeDocId;
      if (!docId) return;
      const curDoc = get().docs.find((d) => d.id === docId);
      if (!curDoc) return;
      const ensured = ensureDocArtboards(curDoc);
      const switched = ensured.activeArtboardId !== artboardId;
      if (switched) {
        get().switchArtboardPage(artboardId);
      }
      if (!layerId) {
        set({ selectedLayerId: null, selectedLayerIds: [] });
        return;
      }
      if (additive && !switched) {
        get().toggleLayerSelection(layerId);
      } else {
        get().setSelectedLayer(layerId);
      }
    },

    requestDeleteLayer: (id) => {
      const doc = get().docs.find((d) => d.id === get().activeDocId);
      if (!doc) return;
      const layer = findLayerById(doc.layers, id);
      if (!layer) return;
      set({ confirmDelete: { kind: 'layer', id, name: layer.name } });
    },

    requestDeleteSelectedLayers: () => {
      const ids = get().selectedLayerIds;
      if (ids.length === 0) return;
      if (ids.length === 1) {
        get().requestDeleteLayer(ids[0]);
        return;
      }
      set({ confirmDelete: { kind: 'layers', id: ids[0], ids: [...ids], name: `${ids.length} selected layers` } });
    },

    requestDeleteArtboard: (pageId) => {
      const doc = get().docs.find((d) => d.id === get().activeDocId);
      if (!doc) return;
      const ensured = ensureDocArtboards(doc);
      if (ensured.artboards.length <= 1) {
        get().showToast('At least 1 artboard is required');
        return;
      }
      const target = ensured.artboards.find((a) => a.id === pageId);
      if (!target) return;
      set({ confirmDelete: { kind: 'artboard', id: pageId, name: target.name } });
    },

    cancelConfirmDelete: () => set({ confirmDelete: null }),

    confirmDeleteAction: () => {
      const pending = get().confirmDelete;
      set({ confirmDelete: null });
      if (!pending) return;
      if (pending.kind === 'layer') {
        get().deleteLayer(pending.id);
        get().showToast(`Deleted layer "${pending.name}"`);
      } else if (pending.kind === 'layers' && pending.ids?.length) {
        get().deleteLayers(pending.ids);
        get().showToast(`Deleted ${pending.ids.length} layers`);
      } else {
        get().deleteArtboardPage(pending.id);
      }
    },

    switchArtboardPage: (pageId) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        if (ensured.activeArtboardId === pageId) return d;
        const target = ensured.artboards.find((a) => a.id === pageId);
        if (!target) return d;
        const saved = ensured.artboards.map((a) =>
          a.id === ensured.activeArtboardId
            ? { ...a, width: d.width, height: d.height, background: d.background, colorSpace: d.colorSpace, layers: cloneLayers(d.layers) }
            : a
        );
        return {
          ...d,
          width: target.width,
          height: target.height,
          background: target.background,
          colorSpace: target.colorSpace,
          layers: cloneLayers(target.layers),
          artboards: saved,
          activeArtboardId: pageId,
        };
      }, undefined, null);
    },

    deleteArtboardPage: (pageId) => {
      const docId = get().activeDocId;
      if (!docId) return;
      const curDoc = get().docs.find((d) => d.id === docId);
      if (!curDoc) return;
      const ensured = ensureDocArtboards(curDoc);
      if (ensured.artboards.length <= 1) {
        get().showToast('At least 1 artboard is required');
        return;
      }
      const remaining = ensured.artboards.filter((a) => a.id !== pageId);
      const nextActive = ensured.activeArtboardId === pageId ? remaining[0] : remaining.find((a) => a.id === ensured.activeArtboardId) || remaining[0];
      pushDocUpdate(
        docId,
        (d) => ({
          ...d,
          width: nextActive.width,
          height: nextActive.height,
          background: nextActive.background,
          colorSpace: nextActive.colorSpace,
          layers: cloneLayers(nextActive.layers),
          artboards: remaining,
          activeArtboardId: nextActive.id,
        }),
        'Delete Artboard',
        null
      );
      get().showToast('Artboard removed');
    },

    duplicateActiveArtboardPage: () => {
      const docId = get().activeDocId;
      if (!docId) return;
      let dupName = 'Screen Copy';
      pushDocUpdate(
        docId,
        (d) => {
          const ensured = ensureDocArtboards(d);
          const curIdx = ensured.artboards.findIndex((a) => a.id === ensured.activeArtboardId);
          const curPage = ensured.artboards[curIdx] || ensured.artboards[0];
          const synced = ensured.artboards.map((a) =>
            a.id === ensured.activeArtboardId
              ? { ...a, width: d.width, height: d.height, background: d.background, colorSpace: d.colorSpace, layers: cloneLayers(d.layers) }
              : a
          );
          const newId = uid('ab');
          dupName = `${curPage.name} Copy`;
          const copyPage: ArtboardPage = {
            ...curPage,
            id: newId,
            name: dupName,
            layers: cloneLayers(d.layers),
          };
          const nextBoards = [...synced];
          nextBoards.splice(curIdx + 1, 0, copyPage);
          return {
            ...d,
            artboards: nextBoards,
            activeArtboardId: newId,
          };
        },
        'Duplicate Screen',
        null
      );
      get().showToast(`Duplicated: ${dupName}`);
    },

    addMasterPage: (name) => {
      const docId = get().activeDocId;
      if (!docId) return;
      const m: MasterPage = {
        id: uid('mst'),
        name: name?.trim() || `Master ${Math.floor(Math.random() * 90 + 10)}`,
        showHeader: true,
        headerText: 'SYMMETRY DESIGN · EDITION',
        showFooter: true,
        footerText: '© @iaadeshrai · Page',
        showMarginFrame: true,
        showColumns: 3,
        accentColor: get().accentColor,
      };
      pushDocUpdate(
        docId,
        (d) => ({ ...d, masterPages: [...(d.masterPages || []), m] }),
        'Add Master Page'
      );
      get().showToast(`Created ${m.name}`);
    },

    updateMasterPage: (id, patch) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => ({
        ...d,
        masterPages: (d.masterPages || []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },

    deleteMasterPage: (id) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(
        docId,
        (d) => ({
          ...d,
          masterPages: (d.masterPages || []).filter((m) => m.id !== id),
          artboards: (d.artboards || []).map((a) => (a.masterPageId === id ? { ...a, masterPageId: undefined } : a)),
        }),
        'Delete Master Page'
      );
      get().showToast('Master page deleted');
    },

    assignMasterPageToActive: (masterId) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        return {
          ...d,
          artboards: ensured.artboards.map((a) =>
            a.id === ensured.activeArtboardId ? { ...a, masterPageId: masterId } : a
          ),
          activeArtboardId: ensured.activeArtboardId,
        };
      });
      get().showToast(masterId ? 'Applied Master Page to active screen' : 'Cleared Master Page');
    },

    convertArtboardsToSlices: () => {
      const doc = get().docs.find((d) => d.id === get().activeDocId);
      if (!doc) return;
      const ensured = ensureDocArtboards(doc);
      const nextSlices: ExportSlice[] = ensured.artboards.map((ab) => ({
        id: uid('slc'),
        name: ab.name.replace(/\s+/g, '_'),
        x: 0,
        y: 0,
        width: ab.width,
        height: ab.height,
        format: ab.colorSpace === 'CMYK' ? 'pdf' : 'png',
        scale: 2,
        enabled: true,
      }));
      set({ exportSlices: nextSlices });
      get().showToast(`Created ${nextSlices.length} slice${nextSlices.length === 1 ? '' : 's'} from artboards`);
    },

    knifeSplitSelectedLayer: () => {
      const { activeDocId, selectedLayerId, docs } = get();
      if (!activeDocId || !selectedLayerId) {
        get().showToast('Select a layer first to split with Knife');
        return;
      }
      const doc = docs.find((d) => d.id === activeDocId);
      const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
      if (!layer) return;
      const halfW = Math.max(24, Math.round(layer.width / 2 - 6));
      const rightCopy: LayerNode = {
        ...cloneLayers([layer])[0],
        id: uid('lyr'),
        name: `${layer.name} (Slice R)`,
        x: layer.x + halfW + 12,
        width: halfW,
      };
      pushDocUpdate(
        activeDocId,
        (d) => ({
          ...d,
          layers: [
            ...mapLayerTree(d.layers, layer.id, (n) => ({ ...n, name: `${n.name} (Slice L)`, width: halfW })),
            rightCopy,
          ],
        }),
        'Knife Split',
        rightCopy.id
      );
      get().showToast('Knife split layer into 2 editable pieces');
    },

    blendLayersAction: () => {
      const { activeDocId, docs } = get();
      if (!activeDocId) return;
      const doc = docs.find((d) => d.id === activeDocId);
      if (!doc || doc.layers.length < 2) {
        get().showToast('Need at least 2 layers to create a Blend');
        return;
      }
      const a = doc.layers[doc.layers.length - 2];
      const b = doc.layers[doc.layers.length - 1];
      const steps = 3;
      const blended: LayerNode[] = [];
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 1);
        blended.push({
          ...cloneLayers([a])[0],
          id: uid('bld'),
          name: `Blend ${i}`,
          x: Math.round(a.x + (b.x - a.x) * t),
          y: Math.round(a.y + (b.y - a.y) * t),
          width: Math.round(a.width + (b.width - a.width) * t),
          height: Math.round(a.height + (b.height - a.height) * t),
          rotation: Math.round(a.rotation + (b.rotation - a.rotation) * t),
          opacity: Number((a.opacity + (b.opacity - a.opacity) * t).toFixed(2)),
        });
      }
      pushDocUpdate(
        activeDocId,
        (d) => ({ ...d, layers: [...d.layers.slice(0, -1), ...blended, b] }),
        'Vector Blend (3 steps)'
      );
      get().showToast('Created 3-step vector blend');
    },

    setLanguage: (language) => {
      try { localStorage.setItem(LANG_KEY, language); } catch { /* ignore */ }
      set({ language });
      get().showToast(language === 'hi' ? 'भाषा: हिन्दी' : 'Language: English');
    },

    setProfileOpen: (profileOpen) => set({ profileOpen }),
    setRefPanelOpen: (refPanelOpen) => set({ refPanelOpen }),

    updateUserProfile: (patch) => {
      const next = { ...get().userProfile, ...patch };
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ userProfile: next });
    },

    startOtpSignIn: (email, name, method = 'email') => {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      const next: UserProfile = {
        ...get().userProfile,
        email: email.trim() || 'designer@symmetry.studio',
        name: (name?.trim() || email.split('@')[0] || 'Designer').slice(0, 32),
        authMethod: method,
        signedIn: false,
        verified: false,
        pendingOtp: otp,
      };
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ userProfile: next });
      get().showToast(`Demo OTP code: ${otp} (sandbox verification)`);
      return otp;
    },

    verifyOtpCode: (code) => {
      const cur = get().userProfile;
      if (!cur.pendingOtp || code.trim() !== cur.pendingOtp) {
        get().showToast('Invalid 6-digit OTP code');
        return false;
      }
      const next: UserProfile = {
        ...cur,
        signedIn: true,
        verified: true,
        pendingOtp: undefined,
      };
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ userProfile: next });
      get().showToast(`Verified! Welcome ${next.name}`);
      return true;
    },

    signOutProfile: () => {
      const next: UserProfile = { ...DEFAULT_PROFILE, defaultDpi: get().userProfile.defaultDpi, defaultColorSpace: get().userProfile.defaultColorSpace };
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ userProfile: next });
      get().showToast('Signed out');
    },

    setBillingProvider: (provider) => {
      const next = { ...get().billing, provider };
      try { localStorage.setItem(BILLING_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ billing: next });
    },

    updateBillingMeta: (patch) => {
      const next = { ...get().billing, ...patch };
      try { localStorage.setItem(BILLING_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ billing: next });
    },

    regenerateIdempotencyKey: () => {
      const next = { ...get().billing, idempotencyKey: makeIdempotencyKey() };
      try { localStorage.setItem(BILLING_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ billing: next });
    },

    completeLifetimePurchase: () => {
      const cur = get().billing;
      if (cur.lifetimeActive && cur.lastReceiptId) {
        get().showToast(`Idempotent guard: Already active (${cur.lastReceiptId})`);
        return { ok: true, duplicate: true, receiptId: cur.lastReceiptId };
      }
      const receiptId = `SYM-${cur.provider.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
      const sigRaw = `${cur.idempotencyKey}|${receiptId}|lifetime`;
      let hash = 0;
      for (let i = 0; i < sigRaw.length; i++) hash = ((hash << 5) - hash + sigRaw.charCodeAt(i)) | 0;
      const webhookSig = `sha256=${Math.abs(hash).toString(16).padStart(8, '0')}…sandbox`;
      const next: BillingState = {
        ...cur,
        lifetimeActive: true,
        lastReceiptId: receiptId,
        lastWebhookSig: webhookSig,
        purchasedAt: Date.now(),
      };
      try { localStorage.setItem(BILLING_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      set({ billing: next });
      get().showToast(`Lifetime unlocked! Receipt ${receiptId} (Sandbox)`);
      return { ok: true, receiptId };
    },

    addGlobalPantone: (code, hex) => {
      if (!/^#[0-9a-fA-F]{6}$/.test(hex.trim())) return;
      const upper = hex.trim().toUpperCase();
      const entry: GlobalPantone = {
        id: uid('pms'),
        code: code.trim() || `PMS Custom ${upper}`,
        hex: upper,
        isCustom: true,
      };
      const next = [entry, ...get().globalPantones];
      savePantones(next);
      set({ globalPantones: next });
      get().showToast(`Saved global spot: ${entry.code}`);
    },

    updateGlobalPantone: (id, newHex) => {
      if (!/^#[0-9a-fA-F]{6}$/.test(newHex.trim())) return;
      const upper = newHex.trim().toUpperCase();
      const old = get().globalPantones.find((p) => p.id === id);
      if (!old) return;
      const oldHex = old.hex.toLowerCase();
      const nextPantones = get().globalPantones.map((p) => (p.id === id ? { ...p, hex: upper } : p));
      savePantones(nextPantones);
      // Sync live across ALL layers and ALL artboards matching oldHex!
      const syncTree = (nodes: LayerNode[]): LayerNode[] =>
        nodes.map((n) => ({
          ...n,
          fill: n.fill.toLowerCase() === oldHex ? upper : n.fill,
          stroke: n.stroke.color.toLowerCase() === oldHex ? { ...n.stroke, color: upper } : n.stroke,
          children: n.children ? syncTree(n.children) : undefined,
        }));
      const nextDocs = get().docs.map((d) => ({
        ...d,
        layers: syncTree(d.layers),
        artboards: d.artboards?.map((ab) => ({ ...ab, layers: syncTree(ab.layers) })),
      }));
      saveDocs(nextDocs);
      set({ globalPantones: nextPantones, docs: nextDocs });
      get().showToast(`Global sync: ${old.code} → ${upper}`);
    },

    deleteGlobalPantone: (id) => {
      const next = get().globalPantones.filter((p) => p.id !== id);
      savePantones(next);
      set({ globalPantones: next });
      get().showToast('Removed global Pantone color');
    },

    importImageLayer: (dataUrl, name, naturalW, naturalH) => {
      const doc = get().docs.find((d) => d.id === get().activeDocId);
      if (!doc) return;
      const maxDim = Math.min(doc.width, doc.height) * 0.72;
      const ratio = naturalW / Math.max(1, naturalH);
      const w = ratio >= 1 ? maxDim : maxDim * ratio;
      const h = ratio >= 1 ? maxDim / ratio : maxDim;
      get().addLayer(
        {
          id: uid('img'),
          name: name || 'Imported Image',
          type: 'pixel',
          visible: true,
          locked: false,
          opacity: 1,
          noise: 0,
          blendMode: 'normal',
          tagColor: '#4ade80',
          x: Math.round((doc.width - w) / 2),
          y: Math.round((doc.height - h) / 2),
          width: Math.round(w),
          height: Math.round(h),
          rotation: 0,
          fill: 'none',
          stroke: { ...DEFAULT_STROKE, color: 'none', width: 0 },
          fx: { ...DEFAULT_FX },
          imageData: dataUrl,
        },
        `Import ${name}`,
        true
      );
      get().showToast(`Imported "${name}" onto artboard`);
    },

    setBrush: (patch) => {
      const next = { ...get().brush, ...patch };
      set({
        brush: next,
        ...(patch.size !== undefined ? { strokeWidth: patch.size } : {}),
        ...(patch.opacity !== undefined ? { brushOpacity: patch.opacity } : {}),
        ...(patch.flow !== undefined ? { brushFlow: patch.flow } : {}),
      });
    },

    addCustomBrush: (brush) => {
      const next = [brush, ...get().customBrushes];
      saveCustomBrushes(next);
      set({
        customBrushes: next,
        brush: {
          preset: 'custom',
          customBrushId: brush.id,
          size: brush.size,
          opacity: brush.opacity,
          flow: brush.flow,
          stabilizer: brush.stabilizer ?? 35,
          dashed: brush.dashed,
          blur: brush.blur,
          glow: brush.glow,
          spacing: brush.spacing ?? 35,
          tipImage: brush.tipImage,
        },
        strokeWidth: brush.size,
        brushOpacity: brush.opacity,
        brushFlow: brush.flow,
        activeTool: 'brush',
      });
    },

    deleteCustomBrush: (id) => {
      const next = get().customBrushes.filter((b) => b.id !== id);
      saveCustomBrushes(next);
      const cur = get().brush;
      set({
        customBrushes: next,
        ...(cur.customBrushId === id ? { brush: { ...DEFAULT_BRUSH } } : {}),
      });
      get().showToast('Custom brush removed');
    },

    addCustomFont: (font) => {
      const next = [font, ...get().customFonts.filter((f) => f.name.toLowerCase() !== font.name.toLowerCase())];
      saveCustomFonts(next);
      set({ customFonts: next });
    },

    deleteCustomFont: (id) => {
      const next = get().customFonts.filter((f) => f.id !== id);
      saveCustomFonts(next);
      set({ customFonts: next });
      get().showToast('Imported font removed');
    },

    setFloatOffset: (key, pos) => set({ floats: { ...get().floats, [key]: pos } }),

    resetFloats: () => {
      set({
        floats: {
          topBar: { x: 0, y: 0 },
          leftDock: { x: 0, y: 0 },
          subBar: { x: 0, y: 0 },
          rightDock: { x: 0, y: 0 },
          drawer: { x: 0, y: 0 },
        },
        drawer: { ...get().drawer, offsetX: 0, offsetY: 0 },
      });
      get().showToast('Reset all floating tool positions');
    },

    openDocument: (id) => {
      const doc = get().docs.find((d) => d.id === id);
      if (!doc) return;
      const snap: HistorySnapshot = {
        id: uid('hist'),
        label: 'Opened Document',
        timestamp: Date.now(),
        layers: cloneLayers(doc.layers),
        background: doc.background,
      };
      set({
        view: 'editor',
        activeDocId: id,
        selectedLayerId: doc.layers[doc.layers.length - 1]?.id ?? null,
        history: [snap],
        historyIndex: 0,
        viewport: { panX: -32, panY: 18, zoom: 0.56, showGrid: false, showGuides: true, snapEnabled: true },
        drawer: { ...get().drawer, open: true, activePanel: 'layers', offsetX: 0, offsetY: 0 },
      });
    },

    closeToHome: () => set({ view: 'home' }),

    createDocument: ({ title, width, height, background, colorSpace = 'RGB', initialBoards = 1, withCurvedText }) => {
      const id = uid('doc');
      const w = Math.max(200, Math.min(4096, Math.round(width)));
      const h = Math.max(200, Math.min(4096, Math.round(height)));
      const layers: LayerNode[] = [];
      if (withCurvedText) {
        const cx = w / 2;
        const cy = h / 2;
        const r = Math.min(w, h) * 0.3;
        layers.push({
          id: uid('lyr'),
          name: 'Guide Circle',
          type: 'ellipse',
          visible: true,
          locked: false,
          opacity: 0.35,
          noise: 0,
          blendMode: 'normal',
          tagColor: '#4ade80',
          x: cx - r, y: cy - r, width: r * 2, height: r * 2, rotation: 0,
          fill: 'none',
          stroke: { color: '#94FF9B', width: 2, cap: 'round', join: 'round', dashed: true },
          fx: { ...DEFAULT_FX },
          isGuide: true,
        });
        layers.push({
          id: uid('lyr'),
          name: 'Curved Headline',
          type: 'textPath',
          visible: true,
          locked: false,
          opacity: 1,
          noise: 0,
          blendMode: 'normal',
          tagColor: '#58EEFF',
          x: cx - r, y: cy - r, width: r * 2, height: r * 2, rotation: 0,
          fill: background === '#ECE9DA' || background === '#eef4f9' || background === '#ffffff' ? '#0d1117' : '#ECE9DA',
          stroke: { color: 'none', width: 0, cap: 'round', join: 'round', dashed: false },
          fx: { ...DEFAULT_FX },
          text: 'SYMMETRY STUDIO',
          fontSize: Math.round(r * 0.16),
          fontFamily: '"Manrope", sans-serif',
          fontWeight: 700,
          letterSpacing: 8,
          arcRadius: r,
          arcAngle: 210,
          textOffset: 50,
        });
      }
      const count = Math.max(1, Math.min(20, Math.round(initialBoards)));
      const artboards: ArtboardPage[] = Array.from({ length: count }, (_, idx) => ({
        id: uid('ab'),
        name: count > 1 ? `Slide ${idx + 1}` : 'Artboard 1',
        width: w,
        height: h,
        colorSpace,
        background,
        layers: idx === 0 ? cloneLayers(layers) : [],
      }));
      const newDoc: ArtboardDoc = {
        id,
        title: title.trim() || 'Untitled Symmetry',
        width: w,
        height: h,
        colorSpace,
        background,
        updatedAt: Date.now(),
        layers,
        artboards,
        activeArtboardId: artboards[0].id,
        swatches: ['#94FF9B', '#ECE9DA', '#0d1117', '#38bdf8', '#4ade80', '#facc15', '#0055FF'],
        accentDot: '#94FF9B',
      };
      const docs = [newDoc, ...get().docs];
      saveDocs(docs);
      const snap: HistorySnapshot = {
        id: uid('hist'),
        label: 'New Artboard',
        timestamp: Date.now(),
        layers: cloneLayers(layers),
        background,
      };
      set({
        docs,
        activeDocId: id,
        view: 'editor',
        newDocOpen: false,
        selectedLayerId: layers[layers.length - 1]?.id ?? null,
        history: [snap],
        historyIndex: 0,
        viewport: { panX: -32, panY: 18, zoom: 0.56, showGrid: false, showGuides: true, snapEnabled: true },
      });
      get().showToast(`Created "${newDoc.title}"`);
    },

    duplicateDocument: (id) => {
      const src = get().docs.find((d) => d.id === id);
      if (!src) return;
      const copy: ArtboardDoc = {
        ...cloneLayers([src as unknown as LayerNode])[0] as unknown as ArtboardDoc,
        id: uid('doc'),
        title: `${src.title} Copy`,
        updatedAt: Date.now(),
      };
      const docs = [copy, ...get().docs];
      saveDocs(docs);
      set({ docs });
      get().showToast('Document duplicated');
    },

    deleteDocument: (id) => {
      const docs = get().docs.filter((d) => d.id !== id);
      saveDocs(docs);
      set({
        docs,
        activeDocId: get().activeDocId === id ? (docs[0]?.id ?? null) : get().activeDocId,
      });
      get().showToast('Document deleted');
    },

    importDocumentJson: (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<ArtboardDoc>;
        if (!parsed.width || !parsed.height || !Array.isArray(parsed.layers)) {
          get().showToast('Invalid Symmetry JSON file');
          return false;
        }
        const imported: ArtboardDoc = {
          id: uid('doc'),
          title: parsed.title || 'Imported Project',
          width: parsed.width,
          height: parsed.height,
          colorSpace: parsed.colorSpace === 'CMYK' ? 'CMYK' : 'RGB',
          background: parsed.background || '#0d1117',
          updatedAt: Date.now(),
          layers: parsed.layers as LayerNode[],
          swatches: Array.isArray(parsed.swatches) ? parsed.swatches : ['#58EEFF', '#ECE9DA', '#0d1117'],
          accentDot: '#94FF9B',
        };
        const docs = [imported, ...get().docs];
        saveDocs(docs);
        set({ docs });
        get().openDocument(imported.id);
        get().showToast(`Imported "${imported.title}"`);
        return true;
      } catch {
        get().showToast('Could not parse JSON file');
        return false;
      }
    },

    setMode: (mode) => {
      const defaultToolByMode: Record<StudioMode, ToolId> = {
        sketch: 'brush',
        vector: 'move',
        pixel: 'brush',
        retouch: 'inpaint',
        layout: 'text',
        create: 'artboard',
        typography: 'text',
        slice: 'crop',
      };
      const defaultPanelByMode: Record<StudioMode, PanelId> = {
        sketch: 'brushes',
        vector: 'layers',
        pixel: 'layers',
        retouch: 'adjust',
        layout: 'masterPages',
        create: 'create',
        typography: 'typography',
        slice: 'slice',
      };
      const curDrawer = get().drawer;
      set({
        mode,
        activeTool: defaultToolByMode[mode],
        drawer: {
          ...curDrawer,
          open: true,
          activePanel: defaultPanelByMode[mode],
        },
      });
      const names: Record<StudioMode, string> = {
        sketch: 'Sketching Studio',
        vector: 'Vector Studio',
        pixel: 'Pixel View Studio',
        retouch: 'Retouching Studio',
        layout: 'Layout & Text Studio',
        create: 'Create & Pages Studio',
        typography: 'Typography Studio',
        slice: 'Slice & Export Studio',
      };
      get().showToast(`${names[mode]} active`);
    },

    setTool: (tool) => set({ activeTool: tool }),
    setSymmetryGuide: (symmetryGuide) => {
      set({ symmetryGuide });
      const labels: Record<SymmetryGuide, string> = {
        none: 'Symmetry Guide Off',
        vertical: 'Vertical Mirror Drawing ON',
        horizontal: 'Horizontal Mirror Drawing ON',
        quad: '4-Way Radial Symmetry ON',
      };
      get().showToast(labels[symmetryGuide]);
    },

    toggleTextCurve: (layerId) => {
      const { activeDocId, docs } = get();
      const doc = docs.find((d) => d.id === activeDocId);
      if (!activeDocId || !doc) return;
      const layer = findLayerById(doc.layers, layerId);
      if (!layer || (layer.type !== 'text' && layer.type !== 'textPath')) return;
      const toCurve = layer.type === 'text';
      pushDocUpdate(
        activeDocId,
        (d) => ({
          ...d,
          layers: mapLayerTree(d.layers, layerId, (n) =>
            toCurve
              ? {
                  ...n,
                  type: 'textPath',
                  arcRadius: Math.min(d.width, d.height) * 0.28,
                  arcAngle: 210,
                  textOffset: 50,
                  width: Math.max(360, n.width),
                  height: Math.max(360, n.width),
                  x: Math.round(d.width / 2 - Math.max(360, n.width) / 2),
                  y: Math.round(d.height / 2 - Math.max(360, n.width) / 2),
                }
              : {
                  ...n,
                  type: 'text',
                  height: Math.round((n.fontSize ?? 48) * 1.4),
                  y: Math.round(d.height / 2 - (n.fontSize ?? 48) * 0.7),
                }
          ),
        }),
        toCurve ? 'Convert to Curved Arc' : 'Straighten Text'
      );
      get().showToast(toCurve ? 'Converted text to Curved Arc' : 'Converted text to Straight line');
    },
    setInsertMode: (insertMode) => {
      set({ insertMode });
      const lbl = insertMode === 'behind' ? 'Insert Behind Selection' : insertMode === 'inside' ? 'Insert Inside Selection' : 'Insert at Top';
      get().showToast(lbl);
    },

    flipSelectedLayer: (axis) => {
      const { activeDocId, selectedLayerId, docs } = get();
      if (!activeDocId || !selectedLayerId) return;
      const doc = docs.find((d) => d.id === activeDocId);
      const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
      if (!layer) return;
      pushDocUpdate(
        activeDocId,
        (d) => ({
          ...d,
          layers: mapLayerTree(d.layers, selectedLayerId, (n) =>
            axis === 'x' ? { ...n, flipX: !n.flipX } : { ...n, flipY: !n.flipY }
          ),
        }),
        axis === 'x' ? 'Flip Horizontal' : 'Flip Vertical'
      );
      get().showToast(axis === 'x' ? 'Flipped Horizontally' : 'Flipped Vertically');
    },

    alignSelectedLayer: (dir) => {
      const { activeDocId, selectedLayerId, docs } = get();
      if (!activeDocId || !selectedLayerId) return;
      const doc = docs.find((d) => d.id === activeDocId);
      const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
      if (!doc || !layer) return;
      let patch: Partial<LayerNode> = {};
      if (dir === 'left') patch = { x: 40 };
      if (dir === 'centerX') patch = { x: Math.round((doc.width - layer.width) / 2) };
      if (dir === 'right') patch = { x: Math.round(doc.width - layer.width - 40) };
      if (dir === 'top') patch = { y: 40 };
      if (dir === 'centerY') patch = { y: Math.round((doc.height - layer.height) / 2) };
      if (dir === 'bottom') patch = { y: Math.round(doc.height - layer.height - 40) };
      if (layer.type === 'path' && layer.points && (patch.x !== undefined || patch.y !== undefined)) {
        const dx = (patch.x ?? layer.x) - layer.x;
        const dy = (patch.y ?? layer.y) - layer.y;
        patch.points = layer.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
      }
      pushDocUpdate(
        activeDocId,
        (d) => ({ ...d, layers: mapLayerTree(d.layers, selectedLayerId, (n) => ({ ...n, ...patch })) }),
        `Align ${dir}`
      );
    },

    applyBooleanOp: (op) => {
      const { activeDocId, selectedLayerId, docs } = get();
      const doc = docs.find((d) => d.id === activeDocId);
      if (!activeDocId || !doc || !selectedLayerId) {
        get().showToast('Select a shape layer first');
        return;
      }
      const idx = doc.layers.findIndex((l) => l.id === selectedLayerId);
      const top = idx >= 0 ? doc.layers[idx] : findLayerById(doc.layers, selectedLayerId);
      if (!top) return;

      if (op === 'divide') {
        if (top.type === 'group' && top.children && top.children.length > 0) {
          pushDocUpdate(
            activeDocId,
            (d) => ({
              ...d,
              layers: [
                ...d.layers.filter((l) => l.id !== top.id),
                ...top.children!.map((c) => ({ ...c })),
              ],
            }),
            'Divide / Ungroup',
            top.children[0].id
          );
          get().showToast('Divided compound into separate layers');
          return;
        }
        get().duplicateLayer(top.id);
        get().showToast('Divided shape into editable parts');
        return;
      }

      if (idx <= 0) {
        // Fallback single-layer visual preview if nothing sits below
        const patch: Partial<LayerNode> =
          op === 'xor'
            ? { blendMode: 'difference' }
            : op === 'subtract'
              ? { opacity: 0.85, stroke: { ...top.stroke, dashed: true } }
              : op === 'intersect'
                ? { blendMode: 'multiply' }
                : { stroke: { ...top.stroke, width: Math.max(2, top.stroke.width + 2) } };
        pushDocUpdate(
          activeDocId,
          (d) => ({ ...d, layers: mapLayerTree(d.layers, top.id, (n) => ({ ...n, ...patch })) }),
          `Geometry: ${op}`
        );
        get().showToast(`Applied ${op.toUpperCase()} geometry`);
        return;
      }

      const bottom = doc.layers[idx - 1];
      const nextTop: LayerNode =
        op === 'subtract'
          ? { ...top, fill: doc.background, blendMode: 'normal', name: `${top.name} (Cutout)` }
          : op === 'xor'
            ? { ...top, blendMode: 'difference', name: `${top.name} (XOR)` }
            : op === 'intersect'
              ? { ...top, blendMode: 'multiply', name: `${top.name} (Intersect)` }
              : { ...top, fill: bottom.fill !== 'none' ? bottom.fill : top.fill, name: `${top.name} (Add)` };

      const grp: LayerNode = {
        id: uid('grp'),
        name: `Compound · ${op.toUpperCase()}`,
        type: 'group',
        visible: true,
        locked: false,
        opacity: 1,
        noise: 0,
        blendMode: 'normal',
        tagColor: '#58EEFF',
        x: Math.min(bottom.x, top.x),
        y: Math.min(bottom.y, top.y),
        width: Math.max(bottom.x + bottom.width, top.x + top.width) - Math.min(bottom.x, top.x),
        height: Math.max(bottom.y + bottom.height, top.y + top.height) - Math.min(bottom.y, top.y),
        rotation: 0,
        fill: 'none',
        stroke: { ...DEFAULT_STROKE, width: 0 },
        fx: { ...DEFAULT_FX },
        expanded: true,
        children: [{ ...bottom }, nextTop],
      };

      pushDocUpdate(
        activeDocId,
        (d) => {
          const next = [...d.layers];
          next.splice(idx - 1, 2, grp);
          return { ...d, layers: next };
        },
        `Boolean ${op.toUpperCase()}`,
        grp.id
      );
      get().showToast(`Created ${op.toUpperCase()} compound`);
    },
    setSelectedLayer: (id) => {
      const doc = get().docs.find((d) => d.id === get().activeDocId);
      const layer = doc ? findLayerById(doc.layers, id) : null;
      if (layer) {
        set({
          selectedLayerId: id,
          selectedLayerIds: id ? [id] : [],
          primaryColor: layer.fill !== 'none' ? layer.fill : get().primaryColor,
          strokeColor: layer.stroke.color !== 'none' ? layer.stroke.color : get().strokeColor,
          strokeWidth: layer.stroke.width > 0 ? layer.stroke.width : get().strokeWidth,
          brushOpacity: Math.round(layer.opacity * 100),
          noiseAmount: Math.round((layer.noise || 0) * 100),
        });
      } else {
        set({ selectedLayerId: id, selectedLayerIds: id ? [id] : [] });
      }
    },

    setSelectedLayers: (ids) => {
      const unique = Array.from(new Set(ids));
      const last = unique[unique.length - 1] ?? null;
      if (unique.length === 1) {
        get().setSelectedLayer(last);
        return;
      }
      set({ selectedLayerIds: unique, selectedLayerId: last });
    },

    toggleLayerSelection: (id) => {
      const cur = get().selectedLayerIds;
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      get().setSelectedLayers(next);
    },

    setActiveColorTarget: (target) => set({ activeColorTarget: target }),

    applyColor: (hex, targetOverride, _commitHistory = false) => {
      const target = targetOverride ?? get().activeColorTarget;
      // History only updates when the user explicitly clicks the Add (+) button.
      set({
        ...(target === 'fill' ? { primaryColor: hex } : { strokeColor: hex }),
      });
      const { activeDocId, selectedLayerIds, selectedLayerId } = get();
      const targets = selectedLayerIds.length > 0 ? selectedLayerIds : (selectedLayerId ? [selectedLayerId] : []);
      if (!activeDocId || targets.length === 0) return;
      const patchFn = (n: LayerNode): LayerNode =>
        target === 'fill'
          ? { ...n, fill: hex }
          : { ...n, stroke: { ...n.stroke, color: hex, width: hex === 'none' ? 0 : Math.max(1, n.stroke.width || get().strokeWidth) } };
      pushDocUpdate(activeDocId, (d) => ({
        ...d,
        layers: targets.reduce((acc, tid) => mapLayerTree(acc, tid, patchFn), d.layers),
      }));
    },

    swapFillStroke: () => {
      const { primaryColor, strokeColor, activeDocId, selectedLayerId } = get();
      set({ primaryColor: strokeColor, strokeColor: primaryColor });
      if (activeDocId && selectedLayerId) {
        pushDocUpdate(
          activeDocId,
          (d) => ({
            ...d,
            layers: mapLayerTree(d.layers, selectedLayerId, (n) => ({
              ...n,
              fill: n.stroke.color,
              stroke: { ...n.stroke, color: n.fill, width: n.fill === 'none' ? 0 : Math.max(2, n.stroke.width || 4) },
            })),
          }),
          'Swap Fill/Stroke'
        );
      }
    },

    setStrokeWidth: (w) => {
      const clamped = Math.max(0, Math.min(400, w));
      set({ strokeWidth: clamped });
      const { activeDocId, selectedLayerId } = get();
      if (activeDocId && selectedLayerId) {
        pushDocUpdate(activeDocId, (d) => ({
          ...d,
          layers: mapLayerTree(d.layers, selectedLayerId, (n) => ({
            ...n,
            stroke: { ...n.stroke, width: clamped },
          })),
        }));
      }
    },

    setBrushOpacity: (v) => {
      const clamped = Math.max(0, Math.min(100, v));
      set({ brushOpacity: clamped });
      const { activeDocId, selectedLayerId } = get();
      if (activeDocId && selectedLayerId) {
        pushDocUpdate(activeDocId, (d) => ({
          ...d,
          layers: mapLayerTree(d.layers, selectedLayerId, (n) => ({
            ...n,
            opacity: clamped / 100,
          })),
        }));
      }
    },

    setBrushFlow: (v) => set({ brushFlow: Math.max(5, Math.min(100, v)) }),

    setNoiseAmount: (v) => {
      const clamped = Math.max(0, Math.min(100, v));
      set({ noiseAmount: clamped });
      const { activeDocId, selectedLayerId } = get();
      if (activeDocId && selectedLayerId) {
        pushDocUpdate(activeDocId, (d) => ({
          ...d,
          layers: mapLayerTree(d.layers, selectedLayerId, (n) => ({
            ...n,
            noise: clamped / 100,
          })),
        }));
      }
    },

    toggleShiftLock: () => set({ shiftLocked: !get().shiftLocked }),

    setFullscreenUi: (v) => {
      set({ fullscreenUi: v });
      try {
        if (v && !document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else if (!v && document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch { /* ignore unsupported WebViews */ }
    },

    toggleFullscreenUi: () => {
      const next = !get().fullscreenUi;
      get().setFullscreenUi(next);
      get().showToast(next ? 'Full Screen · 4-finger tap to exit' : 'Exited Full Screen');
    },

    addSwatch: (hex) => {
      const docId = get().activeDocId;
      if (!docId || !hex || hex === 'none') return;
      const upper = hex.toUpperCase();
      const recent = [upper, ...get().recentColours.filter((c) => c.toLowerCase() !== upper.toLowerCase())].slice(0, 8);
      set({ recentColours: recent });
      pushDocUpdate(docId, (d) => ({
        ...d,
        swatches: d.swatches.some((s) => s.toLowerCase() === upper.toLowerCase()) ? d.swatches : [...d.swatches, upper],
      }));
      get().showToast(`Added ${upper} to History & Palette`);
    },

    clearRecentColours: () => set({ recentColours: [] }),

    startColorDrag: (hex, x, y) => {
      if (!hex || hex === 'none') return;
      set({ colorDrag: { hex, x, y } });
    },

    moveColorDrag: (x, y) => {
      const cur = get().colorDrag;
      if (cur) set({ colorDrag: { ...cur, x, y } });
    },

    cancelColorDrag: () => set({ colorDrag: null }),

    dropColorOnTarget: (layerId, isArtboard) => {
      const drag = get().colorDrag;
      set({ colorDrag: null });
      if (!drag) return;
      const docId = get().activeDocId;
      if (!docId) return;
      set({ primaryColor: drag.hex });

      if (layerId) {
        pushDocUpdate(
          docId,
          (d) => ({
            ...d,
            layers: mapLayerTree(d.layers, layerId, (n) =>
              n.type === 'path' && n.fill === 'none'
                ? { ...n, stroke: { ...n.stroke, color: drag.hex } }
                : { ...n, fill: drag.hex }
            ),
          }),
          `ColorDrop ${drag.hex}`,
          layerId
        );
        const targetDoc = get().docs.find((d) => d.id === docId);
        const targetLayer = targetDoc ? findLayerById(targetDoc.layers, layerId) : null;
        get().showToast(`ColorDrop ${drag.hex} → ${targetLayer?.name || 'Layer'}`);
      } else if (isArtboard) {
        pushDocUpdate(docId, (d) => ({ ...d, background: drag.hex }), `Artboard ColorDrop ${drag.hex}`);
        get().showToast(`Filled artboard with ${drag.hex}`);
      }
    },

    copySelectedLayer: () => {
      const doc = get().docs.find((d) => d.id === get().activeDocId);
      const layer = doc ? findLayerById(doc.layers, get().selectedLayerId) : null;
      if (!layer) return;
      set({ clipboard: cloneLayers([layer])[0] });
      get().showToast(`Copied "${layer.name}"`);
    },

    cutSelectedLayer: () => {
      const { activeDocId, selectedLayerId, docs } = get();
      const doc = docs.find((d) => d.id === activeDocId);
      const layer = doc ? findLayerById(doc.layers, selectedLayerId) : null;
      if (!layer) return;
      set({ clipboard: cloneLayers([layer])[0] });
      get().deleteLayer(layer.id);
      get().showToast(`Cut "${layer.name}"`);
    },

    pasteClipboardLayer: () => {
      const clip = get().clipboard;
      if (!clip) {
        get().showToast('Clipboard is empty');
        return;
      }
      const copy: LayerNode = {
        ...cloneLayers([clip])[0],
        id: uid(clip.type === 'group' ? 'grp' : 'lyr'),
        name: `${clip.name} Copy`,
        x: clip.x + 28,
        y: clip.y + 28,
      };
      get().addLayer(copy, `Paste ${clip.name}`, true);
      get().showToast(`Pasted "${clip.name}"`);
    },

    togglePanel: (panel) => {
      const { drawer } = get();
      if (drawer.open && drawer.activePanel === panel) {
        set({ drawer: { ...drawer, open: false } });
      } else {
        set({ drawer: { ...drawer, open: true, activePanel: panel } });
      }
    },

    openPanel: (panel) => set({ drawer: { ...get().drawer, open: true, activePanel: panel } }),
    closeDrawer: () => set({ drawer: { ...get().drawer, open: false } }),
    toggleDrawerDocked: () => set({ drawer: { ...get().drawer, docked: !get().drawer.docked, offsetX: 0, offsetY: 0 } }),
    setDrawerOffset: (offsetX, offsetY) => set({ drawer: { ...get().drawer, offsetX, offsetY } }),
    setViewport: (patch) => set({ viewport: { ...get().viewport, ...patch } }),
    resetViewport: (fitZoom = 0.56) => set({ viewport: { ...get().viewport, panX: -32, panY: 18, zoom: fitZoom } }),

    setHelpOpen: (helpOpen) => set({ helpOpen }),
    setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
    setNewDocOpen: (newDocOpen) => set({ newDocOpen }),
    setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
    setPendingImport: (pendingImport) => set({ pendingImport }),
    updatePendingImport: (patch) => {
      const cur = get().pendingImport;
      if (cur) set({ pendingImport: { ...cur, ...patch } });
    },
    createDocumentFromImport: (docPatch, fallbackTitle) => {
      const id = uid('doc');
      const incomingBoards = Array.isArray(docPatch.artboards) && docPatch.artboards.length > 0 ? docPatch.artboards : undefined;
      const activeBoard = incomingBoards
        ? incomingBoards.find((b) => b.id === docPatch.activeArtboardId) || incomingBoards[0]
        : undefined;
      const layers = activeBoard
        ? cloneLayers(activeBoard.layers)
        : Array.isArray(docPatch.layers)
          ? (docPatch.layers as LayerNode[])
          : [];
      const imported: ArtboardDoc = {
        id,
        title: docPatch.title || fallbackTitle || 'Imported Document',
        width: Math.max(200, Math.min(4096, Math.round(activeBoard?.width || docPatch.width || 1080))),
        height: Math.max(200, Math.min(4096, Math.round(activeBoard?.height || docPatch.height || 1080))),
        colorSpace: (activeBoard?.colorSpace || docPatch.colorSpace) === 'CMYK' ? 'CMYK' : 'RGB',
        background: activeBoard?.background || docPatch.background || '#ffffff',
        updatedAt: Date.now(),
        layers,
        swatches: Array.isArray(docPatch.swatches) ? docPatch.swatches : ['#0055FF', '#ECE9DA', '#0d1117', '#38bdf8', '#4ade80'],
        accentDot: '#94FF9B',
        ...(incomingBoards ? { artboards: incomingBoards, activeArtboardId: activeBoard!.id } : {}),
      };
      const docs = [imported, ...get().docs];
      saveDocs(docs);
      set({ docs });
      get().openDocument(id);
      if (incomingBoards && incomingBoards.length > 1) {
        // Compute a comfortable fit zoom so all imported artboards appear side-by-side!
        const totalW = incomingBoards.reduce((sum, b) => sum + b.width, 0) + Math.max(0, incomingBoards.length - 1) * 88;
        const maxH = Math.max(...incomingBoards.map((b) => b.height));
        const vw = typeof window !== 'undefined' ? Math.max(360, window.innerWidth - 180) : 1024;
        const vh = typeof window !== 'undefined' ? Math.max(360, window.innerHeight - 190) : 640;
        const fitZ = Math.max(0.05, Math.min(0.65, Math.min(vw / Math.max(1, totalW), vh / Math.max(1, maxH))));
        set({ viewport: { ...get().viewport, zoom: fitZ, panX: 0, panY: 0 } });
        get().showToast(`Opened "${imported.title}" with ${incomingBoards.length} artboards!`);
      }
    },
    addExportSlice: (slice) => {
      const created: ExportSlice = { ...slice, id: uid('slc'), enabled: true };
      set({ exportSlices: [...get().exportSlices, created] });
      get().showToast(`Added slice "${created.name}"`);
    },
    updateExportSlice: (id, patch) => {
      set({ exportSlices: get().exportSlices.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
    },
    deleteExportSlice: (id) => {
      set({ exportSlices: get().exportSlices.filter((s) => s.id !== id) });
    },
    showToast: (msg) => {
      if (toastTimer) window.clearTimeout(toastTimer);
      set({ toast: msg });
      toastTimer = window.setTimeout(() => set({ toast: null }), 2600);
    },

    addLayer: (layer, label = 'Add Layer', select = true) => {
      const { activeDocId, insertMode, selectedLayerId } = get();
      if (!activeDocId) return;
      pushDocUpdate(
        activeDocId,
        (d) => {
          if (insertMode === 'behind' && selectedLayerId) {
            const idx = d.layers.findIndex((l) => l.id === selectedLayerId);
            if (idx >= 0) {
              const next = [...d.layers];
              next.splice(idx, 0, layer);
              return { ...d, layers: next };
            }
          }
          if (insertMode === 'inside' && selectedLayerId) {
            const target = d.layers.find((l) => l.id === selectedLayerId);
            if (target && target.type === 'group') {
              return {
                ...d,
                layers: d.layers.map((l) =>
                  l.id === selectedLayerId
                    ? { ...l, expanded: true, children: [...(l.children || []), layer] }
                    : l
                ),
              };
            }
            if (target) {
              const grp: LayerNode = {
                id: uid('grp'),
                name: `${target.name} Clip`,
                type: 'group',
                visible: true,
                locked: false,
                opacity: 1,
                noise: 0,
                blendMode: 'normal',
                tagColor: target.tagColor,
                x: target.x,
                y: target.y,
                width: target.width,
                height: target.height,
                rotation: 0,
                fill: 'none',
                stroke: { ...DEFAULT_STROKE, width: 0 },
                fx: { ...DEFAULT_FX },
                expanded: true,
                children: [target, layer],
              };
              return {
                ...d,
                layers: d.layers.map((l) => (l.id === selectedLayerId ? grp : l)),
              };
            }
          }
          return { ...d, layers: [...d.layers, layer] };
        },
        label,
        select ? layer.id : undefined
      );
    },

    addNewLayerOfType: (type) => {
      const doc = get().docs.find((d) => d.id === get().activeDocId);
      if (!doc) return;
      const cx = doc.width / 2;
      const cy = doc.height / 2;
      const base: LayerNode = {
        id: uid(type === 'group' ? 'grp' : 'lyr'),
        name:
          type === 'group' ? 'New Group'
            : type === 'rect' ? 'Rectangle'
              : type === 'ellipse' ? 'Circle'
                : type === 'star' ? 'Star Emblem'
                  : type === 'text' ? 'Artistic Text'
                    : type === 'textPath' ? 'Text on Path'
                      : type === 'pixel' ? 'Pixel Layer'
                        : 'Vector Path',
        type,
        visible: true,
        locked: false,
        opacity: 1,
        noise: 0,
        blendMode: 'normal',
        tagColor: '#58EEFF',
        x: cx - 140,
        y: cy - 140,
        width: 280,
        height: 280,
        rotation: 0,
        fill: type === 'path' || type === 'pixel' || type === 'group' ? 'none' : get().primaryColor,
        stroke: {
          ...DEFAULT_STROKE,
          color: type === 'text' || type === 'textPath' ? 'none' : get().strokeColor,
          width: type === 'text' || type === 'textPath' ? 0 : get().strokeWidth,
        },
        fx: { ...DEFAULT_FX },
        ...(type === 'group' ? { expanded: true, children: [] } : {}),
        ...(type === 'rect' ? { cornerRadius: 28 } : {}),
        ...(type === 'star' ? { starPoints: 5, starInnerRatio: 0.44 } : {}),
        ...(type === 'text'
          ? { text: 'Symmetry', fontSize: 64, fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: 2, height: 90, width: 380, x: cx - 190, y: cy - 45 }
          : {}),
        ...(type === 'textPath'
          ? { text: 'CURVED TEXT ON PATH', fontSize: 44, fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: 6, arcRadius: 260, arcAngle: 200, textOffset: 50, x: cx - 260, y: cy - 260, width: 520, height: 520, fill: '#ECE9DA' }
          : {}),
        ...(type === 'path'
          ? { points: [{ x: cx - 120, y: cy + 40 }, { x: cx, y: cy - 90 }, { x: cx + 120, y: cy + 40 }], closed: false }
          : {}),
      };
      get().addLayer(base, `Add ${base.name}`, true);
    },

    updateLayer: (id, patch, recordHistory = false, label = 'Edit Layer') => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(
        docId,
        (d) => ({ ...d, layers: mapLayerTree(d.layers, id, (n) => ({ ...n, ...patch })) }),
        recordHistory ? label : undefined
      );
    },

    batchUpdateLayers: (patches, recordHistory = false, label = 'Edit Layers') => {
      const docId = get().activeDocId;
      if (!docId) return;
      const applyAll = (nodes: LayerNode[]): LayerNode[] =>
        nodes.map((node) => {
          const p = patches[node.id];
          const updated = p ? { ...node, ...p } : node;
          return updated.children ? { ...updated, children: applyAll(updated.children) } : updated;
        });
      pushDocUpdate(
        docId,
        (d) => ({ ...d, layers: applyAll(d.layers) }),
        recordHistory ? label : undefined
      );
    },

    commitHistorySnapshot: (label) => {
      const { activeDocId, docs, history, historyIndex } = get();
      const doc = docs.find((d) => d.id === activeDocId);
      if (!doc) return;
      const nextSnap: HistorySnapshot = {
        id: uid('hist'),
        label,
        timestamp: Date.now(),
        layers: cloneLayers(doc.layers),
        background: doc.background,
      };
      const trimmed = [...history.slice(0, historyIndex + 1), nextSnap].slice(-40);
      set({ history: trimmed, historyIndex: trimmed.length - 1 });
    },

    groupSelectedLayer: () => {
      const { selectedLayerIds, selectedLayerId, groupLayers } = get();
      const targetIds = selectedLayerIds.length > 0 ? selectedLayerIds : (selectedLayerId ? [selectedLayerId] : []);
      groupLayers(targetIds, targetIds.length > 1 ? `Group ${targetIds.length} Layers` : 'Group Layer');
    },

    groupLayers: (rawIds, label) => {
      const { activeDocId } = get();
      const targetIds = Array.from(new Set(rawIds.filter(Boolean)));
      if (!activeDocId || targetIds.length === 0) return;
      const newGrpId = uid('grp');
      pushDocUpdate(
        activeDocId,
        (d) => {
          let curLayers = d.layers;
          const gathered: LayerNode[] = [];
          for (const tid of targetIds) {
            const res = removeFromTree(curLayers, tid);
            if (res.removed) {
              curLayers = res.next;
              gathered.push(res.removed);
            }
          }
          if (gathered.length === 0) return d;
          const grp: LayerNode = {
            id: newGrpId,
            name: gathered.length > 1 ? `Group (${gathered.length})` : 'New Group',
            type: 'group',
            visible: true,
            locked: false,
            opacity: 1,
            noise: 0,
            blendMode: 'normal',
            tagColor: gathered[0].tagColor,
            x: 0, y: 0, width: d.width, height: d.height, rotation: 0,
            fill: 'none',
            stroke: { ...DEFAULT_STROKE, width: 0 },
            fx: { ...DEFAULT_FX },
            expanded: true,
            children: gathered,
          };
          return { ...d, layers: [...curLayers, grp] };
        },
        label || (targetIds.length > 1 ? `Group ${targetIds.length} Layers` : 'Group Layer'),
        newGrpId
      );
      get().showToast(targetIds.length > 1 ? `Grouped ${targetIds.length} layers` : 'Created Group');
    },

    duplicateLayer: (id) => {
      const docId = get().activeDocId;
      if (!docId) return;
      let createdId: string | null = null;
      pushDocUpdate(
        docId,
        (d) => {
          const res = duplicateInTree(d.layers, id);
          createdId = res.newId;
          return { ...d, layers: res.next };
        },
        'Duplicate Layer',
        createdId ?? undefined
      );
    },

    duplicateSelectedLayers: () => {
      const { activeDocId, selectedLayerIds } = get();
      if (!activeDocId || selectedLayerIds.length === 0) return;
      if (selectedLayerIds.length === 1) {
        get().duplicateLayer(selectedLayerIds[0]);
        return;
      }
      const created: string[] = [];
      pushDocUpdate(
        activeDocId,
        (d) => {
          let next = d.layers;
          for (const id of selectedLayerIds) {
            const res = duplicateInTree(next, id);
            next = res.next;
            if (res.newId) created.push(res.newId);
          }
          return { ...d, layers: next };
        },
        `Duplicate ${selectedLayerIds.length} Layers`
      );
      if (created.length > 0) get().setSelectedLayers(created);
    },

    deleteLayer: (id) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(
        docId,
        (d) => ({ ...d, layers: removeFromTree(d.layers, id).next }),
        'Delete Layer',
        get().selectedLayerId === id ? null : get().selectedLayerId
      );
    },

    deleteLayers: (ids) => {
      const docId = get().activeDocId;
      if (!docId || ids.length === 0) return;
      pushDocUpdate(
        docId,
        (d) => {
          let next = d.layers;
          for (const id of ids) next = removeFromTree(next, id).next;
          return { ...d, layers: next };
        },
        `Delete ${ids.length} Layers`,
        null
      );
    },

    moveLayerOrder: (id, dir) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(
        docId,
        (d) => ({ ...d, layers: reorderSibling(d.layers, id, dir) }),
        `Arrange ${dir}`
      );
    },

    reorderLayerTopLevel: (fromId, toId) => {
      const docId = get().activeDocId;
      if (!docId || fromId === toId) return;
      pushDocUpdate(
        docId,
        (d) => {
          const fromIdx = d.layers.findIndex((l) => l.id === fromId);
          const toIdx = d.layers.findIndex((l) => l.id === toId);
          if (fromIdx === -1 || toIdx === -1) return d;
          const next = [...d.layers];
          const [moved] = next.splice(fromIdx, 1);
          next.splice(toIdx, 0, moved);
          return { ...d, layers: next };
        },
        'Reorder Layer'
      );
    },

    cycleLayerTag: (id) => {
      const cycle: LayerTagColor[] = ['none', '#58EEFF', '#4ade80', '#38bdf8', '#a78bfa', '#facc15', '#f43f5e'];
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => ({
        ...d,
        layers: mapLayerTree(d.layers, id, (n) => {
          const i = cycle.indexOf(n.tagColor);
          return { ...n, tagColor: cycle[(i + 1) % cycle.length] };
        }),
      }));
    },

    setLayerBlendMode: (id, mode) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(
        docId,
        (d) => ({ ...d, layers: mapLayerTree(d.layers, id, (n) => ({ ...n, blendMode: mode })) }),
        `Blend ${mode}`
      );
    },

    setArtboardBackground: (bg) => {
      const docId = get().activeDocId;
      if (!docId) return;
      pushDocUpdate(docId, (d) => {
        const ensured = ensureDocArtboards(d);
        return {
          ...d,
          background: bg,
          artboards: ensured.artboards.map((a) => (a.id === ensured.activeArtboardId ? { ...a, background: bg } : a)),
          activeArtboardId: ensured.activeArtboardId,
        };
      }, 'Artboard Fill');
    },

    renameDocument: (title) => {
      const docId = get().activeDocId;
      if (!docId || !title.trim()) return;
      pushDocUpdate(docId, (d) => ({ ...d, title: title.trim() }));
    },

    undo: () => {
      const { history, historyIndex, activeDocId, docs } = get();
      if (!activeDocId || historyIndex <= 0) return;
      const targetIdx = historyIndex - 1;
      const snap = history[targetIdx];
      const nextDocs = docs.map((d) =>
        d.id === activeDocId
          ? { ...d, layers: cloneLayers(snap.layers), background: snap.background }
          : d
      );
      saveDocs(nextDocs);
      set({ docs: nextDocs, historyIndex: targetIdx });
      get().showToast(`Undo: ${history[historyIndex].label}`);
    },

    redo: () => {
      const { history, historyIndex, activeDocId, docs } = get();
      if (!activeDocId || historyIndex >= history.length - 1) return;
      const targetIdx = historyIndex + 1;
      const snap = history[targetIdx];
      const nextDocs = docs.map((d) =>
        d.id === activeDocId
          ? { ...d, layers: cloneLayers(snap.layers), background: snap.background }
          : d
      );
      saveDocs(nextDocs);
      set({ docs: nextDocs, historyIndex: targetIdx });
      get().showToast(`Redo: ${snap.label}`);
    },

    jumpToHistory: (idx) => {
      const { history, activeDocId, docs } = get();
      if (!activeDocId || idx < 0 || idx >= history.length) return;
      const snap = history[idx];
      const nextDocs = docs.map((d) =>
        d.id === activeDocId
          ? { ...d, layers: cloneLayers(snap.layers), background: snap.background }
          : d
      );
      saveDocs(nextDocs);
      set({ docs: nextDocs, historyIndex: idx });
    },
  };
});
