import React, { useEffect, useState } from 'react';
import { X, Plus, Keyboard, Sliders, Sun, Moon, RotateCcw } from '../icons';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { loadUnityAdsConfig, saveUnityAdsConfig } from '../../ads/unityAdsConfig';
import { ColorWheelButton } from '../panels/ColorWheelButton';

const ACCENT_PRESETS = ['#94FF9B', '#0055FF', '#58EEFF', '#EB653F', '#A78BFA', '#F43F5E'];
const SAVED_ACCENTS_KEY = 'symmetry-saved-theme-colors-v1';

function loadSavedAccents(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_ACCENTS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.filter((c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c));
    }
  } catch { /* ignore */ }
  return [];
}

export const Overlays: React.FC = () => {
  const {
    helpOpen,
    setHelpOpen,
    settingsOpen,
    setSettingsOpen,
    theme,
    language,
    setLanguage,
    toggleTheme,
    accentColor,
    setAccentColor,
    glass,
    setGlass,
    resetGlass,
    toast,
    viewport,
    setViewport,
  } = useSymmetryStore();
  const [hexDraft, setHexDraft] = useState(accentColor);
  const [savedAccents, setSavedAccents] = useState<string[]>(() => loadSavedAccents());
  const [unityCfg, setUnityCfg] = useState(() => loadUnityAdsConfig());

  const saveCurrentAccent = () => {
    const upper = accentColor.trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(upper)) return;
    if (ACCENT_PRESETS.includes(upper) || savedAccents.includes(upper)) return;
    const next = [upper, ...savedAccents].slice(0, 12);
    setSavedAccents(next);
    try { localStorage.setItem(SAVED_ACCENTS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const removeSavedAccent = (hex: string) => {
    const next = savedAccents.filter((c) => c !== hex);
    setSavedAccents(next);
    try { localStorage.setItem(SAVED_ACCENTS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  useEffect(() => {
    setHexDraft(accentColor);
  }, [accentColor]);

  return (
    <>
      {/* Help / Shortcuts Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 animate-sym-fade"
          onClick={() => setHelpOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="sym-panel w-full max-w-md rounded-[26px] p-5 space-y-4 animate-sym-pop"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#58EEFF]" />
                <h2 className="text-sm font-semibold text-white">Shortcuts & Gestures</h2>
              </div>
              <button
                onClick={() => setHelpOpen(false)}
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#9aa5b5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              {[
                ['2-Finger Tap', 'Undo'],
                ['3-Finger Tap', 'Redo'],
                ['4-Finger Tap / F', 'Toggle Full Screen'],
                ['2-Finger Pinch', 'Zoom & Pan Canvas'],
                ['Press & Hold (0.45s)', 'Select Layer Under Finger'],
                ['Pan Canvas', 'Space + Drag or Hand Tool'],
                ['Zoom Artboard', 'Mouse Wheel or Zoom Tool'],
                ['Undo / Redo', 'Ctrl+Z / Ctrl+Shift+Z'],
                ['Close Pen Path', 'Click 1st Node or Enter'],
                ['Delete Selected', 'Delete / Backspace'],
                ['Constrain Ratio / 15°', 'Hold Shift or Tap ◎ Ring'],
                ['Cycle Layer Tag', 'Tap right-edge color stripe'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-1.5 px-2.5 rounded-lg bg-white/[0.04]">
                  <span className="text-[#dce3ed]">{k}</span>
                  <span className="font-mono text-[10.5px] text-[#58EEFF]">{v}</span>
                </div>
              ))}
            </div>
            <div className="pt-2.5 border-t border-white/[0.10] flex items-center justify-between text-[10.5px] text-[#8b95a5]">
              <span>Symmetry v4.9.0</span>
              <span className="font-medium text-[#58EEFF]">by @iaadeshrai</span>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 animate-sym-fade"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="sym-panel w-full max-w-sm max-h-[88vh] overflow-y-auto sym-scroll rounded-[26px] p-5 space-y-3.5 animate-sym-pop"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#58EEFF]" />
                <h2 className="text-sm font-semibold text-white">Theme & Glass Settings</h2>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#9aa5b5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Day / Night Mode Switch */}
            <button
              onClick={toggleTheme}
              className="w-full h-9 px-3 rounded-full sym-subcard flex items-center justify-between text-xs font-medium transition active:scale-95"
            >
              <span className="flex items-center gap-2">
                {theme === 'dark' ? <Moon className="w-4 h-4 text-[#58EEFF]" /> : <Sun className="w-4 h-4 text-[#58EEFF]" />}
                Appearance Mode
              </span>
              <span className="text-[11px] text-[#58EEFF]">{theme === 'dark' ? 'Night Glass' : 'Day Glass'}</span>
            </button>

            {/* Quick Hindi / English Switch */}
            <div className="w-full h-9 px-3 rounded-full sym-subcard flex items-center justify-between text-xs">
              <span>Language / भाषा</span>
              <div className="flex gap-1">
                {([['en', 'EN'], ['hi', 'हिं']] as const).map(([code, lbl]) => (
                  <button
                    key={code}
                    onClick={() => setLanguage(code)}
                    className={`px-2.5 h-6 rounded-full text-[10.5px] transition ${
                      language === code ? 'bg-[#58EEFF] text-white' : 'bg-black/15'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Figma-style Live Glass Effect Controls */}
            <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#58EEFF]">Glass</span>
                <button
                  onClick={resetGlass}
                  className="text-[10px] text-[#8b95a5] hover:text-[#58EEFF] flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>

              {/* Glass ON/OFF & Flat UI (Solid White / Black) Toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-black/15">
                <button
                  type="button"
                  onClick={() => setGlass({ enabled: true })}
                  className={`h-7 rounded-full text-[11px] font-semibold transition ${
                    glass.enabled !== false ? 'bg-[#58EEFF] text-[#0d0f12]' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  Glass ON
                </button>
                <button
                  type="button"
                  onClick={() => setGlass({ enabled: false })}
                  className={`h-7 rounded-full text-[11px] font-semibold transition ${
                    glass.enabled === false ? 'bg-[#58EEFF] text-[#0d0f12]' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  Flat UI (Solid)
                </button>
              </div>

              {glass.enabled === false ? (
                <div className="text-[10.5px] opacity-70 text-center py-1 px-2">
                  Flat solid <strong>{theme === 'light' ? '#FFFFFF (White)' : '#2E2F31 (Dark)'}</strong> cards active (zero blur). Toggle Day/Night above to switch!
                </div>
              ) : (
                <>
              {/* Light Angle Dial + Numeric Inputs */}
              <div className="flex items-center gap-3 pb-1">
                <div className="relative w-14 h-14 rounded-2xl bg-black/15 flex items-center justify-center shrink-0 overflow-hidden">
                  <span className="absolute w-3 h-3 rounded-sm border border-white/40" />
                  <span
                    className="absolute w-1 h-6 origin-bottom rounded-full bg-[#58EEFF]"
                    style={{
                      bottom: '50%',
                      transform: `rotate(${glass.lightAngle}deg)`,
                    }}
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <label className="flex items-center justify-between gap-2 h-7 px-2.5 rounded-full bg-black/20 text-[11px]">
                    <span className="text-[#8b95a5]">Angle</span>
                    <input
                      type="number"
                      min={-180}
                      max={180}
                      value={glass.lightAngle}
                      onChange={(e) => setGlass({ lightAngle: Number(e.target.value) || 0 })}
                      className="w-12 bg-transparent text-right font-mono outline-none"
                    />
                    <span className="text-[#8b95a5]">°</span>
                  </label>
                  <label className="flex items-center justify-between gap-2 h-7 px-2.5 rounded-full bg-black/20 text-[11px]">
                    <span className="text-[#8b95a5]">Light</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={glass.lightIntensity}
                      onChange={(e) => setGlass({ lightIntensity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                      className="w-12 bg-transparent text-right font-mono outline-none"
                    />
                    <span className="text-[#8b95a5]">%</span>
                  </label>
                </div>
              </div>

              {/* Live Optical Sliders */}
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-[#8b95a5] w-16 shrink-0">Angle ±</span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={glass.lightAngle}
                  onChange={(e) => setGlass({ lightAngle: Number(e.target.value) })}
                  className="sym-slider flex-1"
                />
                <span className="font-mono w-9 text-right shrink-0">{glass.lightAngle > 0 ? `+${glass.lightAngle}` : glass.lightAngle}°</span>
              </div>
              {(
                [
                  { k: 'refraction', label: 'Refraction', min: 0, max: 100, step: 1, val: glass.refraction },
                  { k: 'depth', label: 'Depth', min: 0, max: 100, step: 1, val: glass.depth },
                  { k: 'dispersion', label: 'Dispersion', min: 0, max: 100, step: 1, val: glass.dispersion },
                  { k: 'frost', label: 'Frost', min: 0, max: 40, step: 1, val: glass.frost },
                  { k: 'splay', label: 'Splay', min: 0, max: 100, step: 1, val: glass.splay },
                  { k: 'stroke', label: 'Stroke', min: 0, max: 2, step: 0.02, val: glass.stroke },
                ] as const
              ).map((s) => (
                <div key={s.k} className="flex items-center gap-2 text-[11px]">
                  <span className="text-[#8b95a5] w-16 shrink-0">{s.label}</span>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={s.val}
                    onChange={(e) => setGlass({ [s.k]: Number(e.target.value) })}
                    className="sym-slider flex-1"
                  />
                  <span className="font-mono w-8 text-right shrink-0">{s.val}</span>
                </div>
              ))}
                </>
              )}
            </div>
            <div className="sym-subcard rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#8b95a5]">UI Primary Color</span>
                <button
                  onClick={() => setAccentColor('#94FF9B')}
                  className="text-[10px] text-[#58EEFF] hover:opacity-80"
                >
                  Reset
                </button>
              </div>
              <div className="flex items-center gap-2">
                <ColorWheelButton
                  value={accentColor}
                  onChange={setAccentColor}
                  rainbow
                  title="Pick any custom UI color"
                  className="w-9 h-9 rounded-full shrink-0 cursor-pointer border border-white/30"
                />
                <input
                  value={hexDraft}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase();
                    setHexDraft(v);
                    if (/^#[0-9A-F]{6}$/.test(v.trim())) {
                      setAccentColor(v.trim());
                    }
                  }}
                  placeholder="#58EEFF"
                  className="flex-1 h-8 px-3 rounded-full bg-black/30 border border-white/15 text-xs font-mono text-white outline-none focus:border-[#58EEFF]"
                />
                <button
                  type="button"
                  onClick={saveCurrentAccent}
                  title="Save current theme color to your presets"
                  className="h-8 px-2.5 rounded-full bg-[#58EEFF] text-[#0d0f12] text-[10.5px] font-semibold flex items-center gap-1 shrink-0 active:scale-95 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Save
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {ACCENT_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => setAccentColor(hex)}
                    title={hex}
                    className={`w-6 h-6 rounded-full border-2 transition hover:scale-110 ${
                      accentColor.toUpperCase() === hex ? 'border-white scale-110' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              {savedAccents.length > 0 && (
                <div className="pt-1 border-t border-white/10 space-y-1.5">
                  <div className="text-[9.5px] uppercase tracking-wider opacity-60">Saved Theme Colors</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {savedAccents.map((hex) => (
                      <div key={hex} className="relative group">
                        <button
                          type="button"
                          onClick={() => setAccentColor(hex)}
                          title={`${hex} (click to apply)`}
                          className={`w-6 h-6 rounded-full border-2 transition hover:scale-110 block ${
                            accentColor.toUpperCase() === hex ? 'border-white scale-110' : 'border-white/25'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                        <button
                          type="button"
                          onClick={() => removeSavedAccent(hex)}
                          title={`Remove ${hex}`}
                          className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[8px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] cursor-pointer">
                <span className="text-[#dce3ed]">Show Canvas Grid</span>
                <input
                  type="checkbox"
                  checked={viewport.showGrid}
                  onChange={(e) => setViewport({ showGrid: e.target.checked })}
                  className="accent-[#58EEFF] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] cursor-pointer">
                <span className="text-[#dce3ed]">Show Curved Text Guides</span>
                <input
                  type="checkbox"
                  checked={viewport.showGuides}
                  onChange={(e) => setViewport({ showGuides: e.target.checked })}
                  className="accent-[#58EEFF] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] cursor-pointer">
                <span className="text-[#dce3ed]">Print Bleed & Safe Zone</span>
                <input
                  type="checkbox"
                  checked={Boolean(viewport.showBleed)}
                  onChange={(e) => setViewport({ showBleed: e.target.checked })}
                  className="accent-[#58EEFF] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.04] cursor-pointer">
                <span className="text-[#dce3ed]">Magnetic Snapping</span>
                <input
                  type="checkbox"
                  checked={viewport.snapEnabled}
                  onChange={(e) => setViewport({ snapEnabled: e.target.checked })}
                  className="accent-[#58EEFF] w-4 h-4"
                />
              </label>
            </div>
            {/* Unity Ads Settings (Home Banner + 30m Interstitial) */}
            <div className="sym-subcard rounded-2xl p-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#58EEFF]">Unity Ads</span>
                <label className="flex items-center gap-1.5 text-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={unityCfg.testMode}
                    onChange={(e) => {
                      const next = { ...unityCfg, testMode: e.target.checked };
                      setUnityCfg(next);
                      saveUnityAdsConfig(next);
                    }}
                    className="accent-[#58EEFF]"
                  />
                  Test Mode
                </label>
              </div>
              <input
                value={unityCfg.gameIdAndroid}
                onChange={(e) => {
                  const next = { ...unityCfg, gameIdAndroid: e.target.value.trim() };
                  setUnityCfg(next);
                  saveUnityAdsConfig(next);
                }}
                placeholder="Unity Android Game ID (e.g. 5678910)"
                className="w-full h-7 px-2.5 rounded-full bg-black/15 font-mono text-[10px] outline-none"
              />
              <div className="flex items-center justify-between text-[9.5px] text-[#8b95a5]">
                <span>Home Banner · Pop-up every 30 min</span>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    window.dispatchEvent(new Event('sym-preview-unity-ad'));
                  }}
                  className="text-[#58EEFF] hover:opacity-80 font-medium"
                >
                  Preview Ad
                </button>
              </div>
            </div>

            <p className="text-[10.5px] text-[#7c8797]">
              Symmetry v4.9.0 · Primary Accent <span className="font-mono text-[#58EEFF]">{accentColor}</span> · by <span className="text-[#58EEFF]">@iaadeshrai</span>
            </p>
          </div>
        </div>
      )}

      {/* Animated Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
          <div className="sym-panel px-4 py-2 rounded-full text-xs text-white border border-[#58EEFF]/45 shadow-[0_10px_28px_rgba(0,0,0,0.55)] animate-sym-pop whitespace-nowrap">
            {toast}
          </div>
        </div>
      )}
    </>
  );
};
