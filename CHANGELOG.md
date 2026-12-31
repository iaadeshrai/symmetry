# Changelog

All notable releases of **Symmetry — Creative Design Studio** by [@iaadeshrai](https://github.com/iaadeshrai).

## [v4.9.0] — 2026-12-31
### Added
- **Table-Grid Multi-Artboard Creator (`LayersPanel.tsx`):** New **`Grid`** button right next to **`+ Board`** lets you specify **`Rows (1–6)`**, **`Cols (1–6)`**, **`Gap (px)`**, and **`Transparent Background`** to add an exact 2D table grid of artboards in one click.
- **True Transparent Artboards & Alpha Export (`NewDocModal.tsx`, `LayersPanel.tsx`, `ArtboardCanvas.tsx`, `svgHelpers.ts`, `exportUtils.ts`):** Create or switch any artboard to **`transparent`** (checkerboard canvas preview), and export **PNG / WebP / SVG** with true alpha transparency (no solid white fill).
- **Minimal Floating Reference & Navigator Panel (`ReferencePanel.tsx`, `TopBar.tsx`, `EditorView.tsx`):** Hidden by default; toggle from **Wrench Menu → `Reference & Navigator`**. Draggable header, **bottom-right resize handle**, **Reference Image** tab (zoom `50–400%`, pan, **click-to-pick exact pixel color** into active color), and **Navigator** tab (live overview, zoom controls, fit to screen).
- **Android APK version bumped to `versionCode 22` / `versionName "4.9.0"`.**

---

## [v4.8.0] — 2026-12-31
### Added / Changed
- **2-Finger Pinch-to-Group Layers (`LayersPanel.tsx` & `useSymmetryStore.ts`):** Pinch two fingers together over layer rows inside the Layers Panel to automatically group all spanning (or multi-selected) layers into a new collapsible Group folder (`groupLayers`).
- **Live Mini Shape Preview Thumbnails (`LayersPanel.tsx`):** Every Rectangle, Ellipse, Star, Vector Stroke/Path, Artistic Text, Curved Text, Group (2×2 mini mosaic), and Image now renders a live SVG preview thumbnail directly inside its Layers row.
- **Full Layers Visibility & No Clipping (`LayersPanel.tsx` & `FloatingDrawer.tsx`):** Widened Layers drawer to `300px`, increased height budget, fixed `h-full` flex squeeze, and made Lock/Eye/Color-Tag buttons visible on every Artboard row.
- **Affinity iPad Studio Shell & Theme Alignment (`index.css`, `TopBar.tsx`, `HomeView.tsx`, `TouchRing.tsx`, `EditorView.tsx`):**
  - Exact 3-capsule Liquid Glass SVG Frame + **Glass ON / Flat UI (Solid `#FFFFFF` Light / `#2E2F31` Dark)** + **Saved Custom Theme Colors**.
  - Exact Active/Inactive icon contrast (`#737373` Light / `#7D7D7D` Dark inactive; flat `var(--sym-primary)` circle + `#1A1A1A` icon active).
  - Split **Wrench** (`Tools, Booleans & Document`) and **Magnet** (`Snap, Arrange & Flip, Grid/Guides/Bleed, Symmetry`) into Affinity-style side-by-side top pills.
  - Added 1-tap **Clean Fullscreen Preview (`Eye`)** toggle in TopBar.
  - Matched **Home Hub** circular `S` orb & `12px` top/left/right outer padding (`calc(12px + env(safe-area-inset-top, 0px))`) to Editor.
  - Upgraded **Modifier Touch Ring** with filled Phosphor icons (`Target` / `ArrowFatUp`) synced to active theme & primary color.
- **Pixel & Vector Studio Tools (`AdjustmentsPanel.tsx`, `ArtboardCanvas.tsx`, `FxPanel.tsx`):**
  - Added Figma / Affinity Studio–style **Smart Ruler Alignment Guides & Between-Shape Distance Badges (`XX px`)** while dragging layers (auto-snaps to Artboard & sibling edges/centers when Snapping is ON).
  - Added interactive **Color-Wheel HSL Adjustment Studio** alongside **Curves Adjustment** (`Curves | HSL Wheel`).
  - Added live draggable on-canvas **Linear Gradient Handle Line** with colored endpoint orbs.
  - Wired **Vector Flood Fill** (fills shapes/paths & artboard background), **Knife Split**, **Transparency**, **Stroke Width**, **Shape Builder (Union)**, and **Vector Blend** tools.
  - Added 1-tap **Sticker / Badge Outline** card at the top of `FxPanel`.
- **Android APK version bumped to `versionCode 21` / `versionName "4.8.0"`.**

---

## [v4.6.0] — 2026-12-30
### Added
- **Artboard Layer Arrange (Up / Down + Drag & Drop) (`useSymmetryStore.ts` & `LayersPanel.tsx`):**
  - Added compact **`↑` / `↓`** buttons directly on each Artboard row and **`Move Up` / `Move Down`** buttons in the Selected Artboard quick strip.
  - Added **`GripVertical` drag-and-drop sorting** to reorder Artboard containers smoothly in `LayersPanel`.
- **Inline Artboard Rename (`LayersPanel.tsx`):** Double-click any Artboard title OR tap the **Pencil icon** to rename it inline (`Enter` saves, `Escape` cancels), plus compact single-line metadata (`1920×1080 · RGB · 0`).
- **Android APK bumped to `versionCode 19` / `versionName "4.6.0"`.**

---

## [v4.5.0] — 2026-12-30
### Added / Changed
- **2D Directional Artboard `+` Placement (`useSymmetryStore.ts` & `ArtboardCanvas.tsx`):** Added true 2D `posX`/`posY` coordinates on artboards — clicking the **Right `+`** creates the new artboard **to the right**, and clicking the **Bottom `+`** creates the new artboard **directly below**. Floating `+` buttons now sit cleanly outside the artboard border and auto-hide when a neighbor occupies that slot. Also fixed duplicate `Artboard N` naming via `getNextArtboardName()`.
- **Removed Redundant Bottom Artboard Pill Bar (`ArtboardCanvas.tsx`):** Removed the floating `Artboard 1 RGB | Artboard 2 RGB | +` strip so the canvas bottom stays clean and never blocks bottom `+` buttons.
- **Arrow / Move Tool Multi-Selection (`ArtboardCanvas.tsx`, `LayersPanel.tsx`, `SelectionBar.tsx`):**
  - Dragging empty space with the **Arrow (`Move`)** tool draws a rubber-band **marquee box** to multi-select all intersecting layers!
  - **`Shift+Click`** toggles layers on canvas or in `LayersPanel`; **`Ctrl/Cmd+A`** selects all layers on the active artboard.
  - Multi-selection shows individual dashed outlines + combined bounding box (`N selected`), drags ALL selected layers together smoothly, applies Fill/Stroke colors to all selected layers, and supports **Group / Duplicate / Confirm Delete (`"Delete N Layers?"`)**.
- **Contrast Fix (`ConfirmDeleteModal.tsx`):** Darkened modal description & subtitle text on Day Glass for crisp readability; routed `SelectionBar` Delete button through `requestDeleteSelectedLayers()`.
- **Android APK bumped to `versionCode 18` / `versionName "4.5.0"`.**

---

## [v4.4.0] — 2026-12-30
### Added
- **Affinity Studio-Style Artboard Layer Containers (`LayersPanel.tsx`):** Every artboard now appears as its own top-level collapsible Artboard Layer container showing name, `W×H`, `RGB/CMYK`, live background color swatch, layer count, customize (`Sliders`), delete, and nested child layers inside (click any layer on any artboard to jump & select!).
- **All Pages Side-by-Side Infinite Canvas (`ArtboardCanvas.tsx`):** Renders ALL artboards in the document side-by-side with unique SVG ID scoping (zero gradient/mask/clip collisions), clickable title headers (tap to select & customize Size / Color / Name), smart **`Fit`** zoom across all pages, and floating mint **`+` quick-add buttons** **below each artboard** and on the **right edge of the last artboard**.
- **Artboard Inline Customizer (`LayersPanel.tsx` & `AppearancePanel.tsx`):** Selecting an artboard (without selecting a layer) reveals quick Name, BG Color swatches + custom color wheel, RGB/CMYK toggle, and full Size/Units controls.
- **Double-Check Delete Confirmation Pop-Up (`ConfirmDeleteModal.tsx`):** Every Layer and Artboard delete action (Layers panel, Create panel, Appearance panel, Left Tool Dock trash, and `Delete`/`Backspace` key) now opens a Liquid Glass confirmation modal before deleting.
- **Authentic Multi-Artboard Import View (`parsers.ts` & `useSymmetryStore.ts`):** Imported multi-page/multi-artboard files (PDF, PDF-compatible AI, multi-artboard PSD with authentic `backgroundColor`, IDML spreads, XLSX sheets) auto-fit side-by-side on the infinite canvas upon opening.
- **Android APK bumped to `versionCode 17` / `versionName "4.4.0"`.**

---

## [v4.3.0] — 2026-12-30
### Changed
- **Ultra-Wide Canvas Zoom (`2%` Far → `10,000%` Close!):** Expanded pinch-to-zoom, mouse wheel zoom, and Zoom tool limits from `20%–400%` to **`2%–10,000%`** (`0.02`–`100`), plus added **`−` / `+` buttons** and comma-formatted readout directly on the bottom-right Zoom pill.
- **Android APK bumped to `versionCode 16` / `versionName "4.3.0"`.**

---

## [v4.2.0] — 2026-12-30
### Fixed
- **Binary Affinity `.af` File Crash (`src/io/adapters.ts` & `src/io/capabilities.ts`):** Fixed `Unexpected token ... is not valid JSON` when opening real binary Serif/Canva `.af` files (e.g. `Price post 12000rs.af · 12.31 MB`). Detects binary containers cleanly, extracts the **largest embedded PNG/JPEG preview** offline directly onto the canvas (or falls back to an informative reference card), and displays a preflight notice suggesting SVG/PDF/PSD export for full editable layers.
- **High-Contrast Mint Labels & Import Preflight UI (`index.css`, `ImportPreflightModal.tsx`):** Auto-darkens accent text labels on light Day Glass (`color-mix(in srgb, var(--sym-primary) 38%, #06141a)`) so `SHAPE GRADIENT FILL`, `TRANSPARENCY GRADIENT`, `CARD AUTH`, and `NATIVE` badges are crisp and readable; improved error pill contrast.
- **Mobile Banner Overlap & Version Label (`UnityAdsBanner.tsx`, `ProfileModal.tsx`):** Lifted Unity banner above bottom-left Settings/Help pill on compact phones (`max-sm:bottom-[68px]`) and updated subtitle to `v4.2.0`.
- **Android APK bumped to `versionCode 15` / `versionName "4.2.0"`.**

---

## [v4.1.0] — 2026-12-28
### Added
- **Multi-Stop Linear & Radial Gradient Studio (`AppearancePanel.tsx`, `ArtboardCanvas.tsx`, `svgHelpers.ts`):** Toggle Gradient on any shape (`rect`, `ellipse`, `star`), switch between **Linear** and **Radial**, rotate **`Angle ±` (`-180°..+180°`)** with quick angle chips, add up to **8 custom color stops** (color picker + position `%` + delete), and apply 6 one-tap gradient presets — fully synced with SVG export.

### Changed / Removed
- **Hidden Idempotency Key & Webhook Sig from UI (`ProfileModal.tsx`):** Removed technical key display from the billing view for a cleaner checkout while keeping silent duplicate-purchase protection active under the hood.
- **Android APK bumped to `versionCode 14` / `versionName "4.1.0"`.**

---

## [v4.0.0] — 2026-12-28
### Added
- **Real Native Unity Ads SDK Connected (`com.unity3d.ads:unity-ads:4.12.5`):**
  - Connected Unity Cloud Dashboard project **`Symmetry Design`** (`492eb29e-60f2-4134-9253-3572b11f5d21`).
  - Configured real numeric **Android Game ID `800563114`**, Banner placement **`BP_Banner_Android`** (Home-page-only native `BannerView`), and Interstitial placement **`BP_Interstitial_Android`** (first Home launch + every 30 min).
  - Added native Android JS bridge `window.SymmetryUnityAds` in `MainActivity.java` with `ACCESS_NETWORK_STATE` permission.
  - Default `testMode: true` until Google Play Store ID is linked on `cloud.unity.com` (toggleable in Settings). Automatically disabled for `₹499` Lifetime Pro users.
- **Android APK bumped to `versionCode 13` / `versionName "4.0.0"`.**

---

## [v3.9.0] — 2026-12-28
### Changed
- **Default Theme Primary Color → `#94FF9B`:** Switched theme primary accent across `index.css`, `useSymmetryStore` (`symmetry-studio-accent-v3` key so existing sessions pick it up immediately), and `Overlays` presets/reset — with automatic high-contrast `#06141a` text on active mint-green pills.
- **Android APK bumped to `versionCode 12` / `versionName "3.9.0"`.**

---

## [v3.8.0] — 2026-12-28
### Added
- **Payee Name `Symmetry Design` & Card Auth 3DS Flow (`ProfileModal.tsx`):** Updated Billing checkout to prominently display **`Symmetry Design`** and added a **Card Auth (`₹499`)** option with formatted card number, Luhn validation, expiry (`MM/YY`), CVV, and in-memory-only 3DS OTP verification (clears card fields immediately, clearly labeled Sandbox mode until live Razorpay/Stripe backend keys are connected).
- **Android APK bumped to `versionCode 11` / `versionName "3.8.0"`.**

---

## [v3.7.0] — 2026-12-28
### Changed
- **Unity Ads Pop-Up Schedule (`UnityInterstitialPopup.tsx`):** Shows the pop-up ad **on first Home screen launch** (1.5s welcome delay, once per fresh session) and then automatically repeats **every 30 minutes** anywhere inside the app (Home or Editor). Still auto-disabled after `₹499` Lifetime Pro activation.
- **Android APK bumped to `versionCode 10` / `versionName "3.7.0"`.**

---

## [v3.6.0] — 2026-12-28
### Added
- **Image Tracing to Vector (`AdjustmentsPanel.tsx`):** Client-side raster → SVG vector silhouette tracer with adjustable threshold that inserts real editable vector shapes onto the artboard.
- **Picture Frame Clipping (`AppearancePanel.tsx` & `ArtboardCanvas.tsx`):** Clip any image/pixel layer inside a **Rect**, **Circle**, or **Star** frame with adjustable Corner Radius (`R`).
- **Corner Radius (`R`) on Shapes & Stars + Transparency Gradient Mode:** Added `Corner Radius (0–180 px)` for rects, picture frames, and stars, plus SVG `<mask>` **Transparency Gradient** (`Angle ±`, `Start %`, `End %`) on any layer.
- **Typography Position & Transform (`TypographyPanel.tsx`):** Added direct `X`/`Y` position inputs and `Rotate ±` slider alongside Kerning, Tracking, Baseline, Shear, H/V Scale, and No Break.
- **Hollow Stroke Ring & Remove Color (`ContextSubBar.tsx` & `ColourPanel.tsx`):** Stroke orb is now a hollow donut ring (empty transparent center), plus a dedicated **`Remove Colour / None` (`Ø`)** button to empty Fill or Stroke in one tap.
- **Android APK bumped to `versionCode 9` / `versionName "3.6.0"`.**

---

## [v3.5.0] — 2026-12-28
### Added
- **Live Curve Energy Histogram & Meter (`AdjustmentsPanel.tsx`):** Upgraded the Curves graph with 24 live tonal histogram energy bars, gradient fill under the curve, computed **`Energy %`** readout pill & progress bar, and live **Shadows (`S`) / Midtones (`M`) / Highlights (`H`)** percentages.
- **Android APK bumped to `versionCode 8` / `versionName "3.5.0"`.**

---

## [v3.4.0] — 2026-12-28
### Added
- **Lifetime One-Time Price Set to `₹499` + Direct UPI Owner Payment (`ProfileModal.tsx`):** Updated default one-time price to **`₹499`**, added **`Direct UPI (₹499)`** as default payment option with configurable UPI ID, live scannable `upi://pay` QR code, UPI app deep-link button, Copy ID, and optional UTR / Transaction ID field.
- **Unity Ads Home-Only Banner & 30-Minute Pop-Up (`src/ads/`):**
  - `UnityAdsBanner.tsx` mounts **only** inside `HomeView` (never on Editor canvas).
  - `UnityInterstitialPopup.tsx` schedules 1 interstitial pop-up every **30 minutes** (`30 * 60 * 1000 ms`).
  - Both automatically disable when Lifetime Pro (`₹499`) is active.
  - Configurable `Unity Android Game ID`, `Test Mode`, and `Preview Ad` button inside Settings (`Overlays.tsx`).
- **Android APK bumped to `versionCode 7` / `versionName "3.4.0"`.**

---

## [v3.3.0] — 2026-12-28
### Added / Restored
- **Always-Visible Procreate Side Brush Size & Opacity Sliders (`ContextSubBar.tsx`):** Removed `hidden sm:flex` so the side vertical glass capsule sliders (`1–400 pt` brush size + `10–100%` opacity) appear on every screen size including phones & tablets, upgraded with live level fill inside each capsule and numeric readout pills.

### Removed
- **Clean Home Hub (`HomeView.tsx`):** Removed `Learn` and `My Templates` tabs and sections so Home opens directly to your clean `Open Docs` workspace.
- **Android APK bumped to `versionCode 6` / `versionName "3.3.0"`.**

---

## [v3.2.0] — 2026-12-28
### Added
- **FX Drop Shadow Angle Dial + `X ±` / `Y ±` & Distance (`FxPanel.tsx`):** Interactive circular Angle dial (`-180°` to `+180°`), polar `Distance` (`0–120 px`), independent **`X ±`** and **`Y ±`** sliders + numeric inputs (`-100` to `+100`), `Blur` (`0–100 px`), Shadow color picker, and signed `±` Hue readout.
- **Glass Light `Angle ±` Slider (`Overlays.tsx`):** Smooth touch-friendly `-180°..+180°` slider directly inside Theme & Glass Settings.
- **Android APK bumped to `versionCode 5` / `versionName "3.2.0"`.**

---

## [v3.1.0] — 2026-12-28
### Added
- **Inline Custom Page Size Creator & Resizer (`CreatePanel.tsx`):** Select custom `W × H`, unit (`px`, `in`, `cm`, `mm`, `ft`, `pt`), `DPI` (`72/150/300`), `RGB/CMYK`, and page name to either `+ Add Page` or `Resize Active` directly inside the Create drawer.
- **Brush Size Expanded to `400 pt`:** Raised maximum brush/stroke size from `48 pt` to **`400 pt`** across `BrushPanel`, `ContextSubBar` vertical capsule slider, `.symbrush` importer, and store clamp, plus a direct numeric input box.

### Changed / Removed
- **Removed `AI Pro` tab & panel** for a cleaner 6-tab toolbar (`Create`, `Vector`, `Pixel`, `Type`, `Layout`, `Slice`).
- **UI Polish:** Lowered `FloatingDrawer` (`top-[98px]`) so it never overlaps `TopGeometryBar` snapping controls on tablet widths, fixed `<select>` vertical text centering, and fixed `GitHub` button casing in `ProfileModal`.
- **Android APK bumped to `versionCode 4` / `versionName "3.1.0"`.**

---

## [v3.0.0] — 2026-12-28
### Added
- **7 Separate Studio Module Tabs (preserving v2 Liquid Glass UI):** `Create`, `Vector`, `Pixel`, `Type`, `Layout`, `Slice`, and `AI Pro` with Framer Motion spring-physics pill transitions and directional artboard animation.
- **Create Module & Master Pages:** iPad & Tablet device presets (`iPad Pro 13"/11"`, `iPad Air 11"`, `iPad Mini 8.3"`, `Xiaomi Pad 5`), one-tap `Duplicate Screen`, and live **Multi-Page Master Pages** (header, footer, margin frame, 2/3/4 column guides).
- **Expanded Vector & Pixel Toolbars:** Affinity-style Vector tools (`Point Transform`, `Knife` split, `Blend` 3-step, `Vector Flood Fill`, `Transparency`) and Photoshop-style Pixel tools (`Selection Brush`, `Marquee`, `Lasso`, `Mixer Brush`, `Inpaint`, `Clone Stamp`, `Patch`, `Healing`, `Dodge`, `Burn`, `Sponge`, `Perspective / Mesh Warp`).
- **Levels, Curves, HSL Lightness, Sharpen & Perspective Warp:** Live interactive Curves SVG preview and `skewX`/`skewY` transform warp synced to SVG export.
- **Slice & High-DPI Export Module:** One-click `Artboard-to-Slice Auto Conversion`, `150/300/600 DPI` lossless PDF/SVG/PSD export presets, PSD rasterized-text note, and batch export.
- **Online Brush Library & `.ABR` Header Loader:** 6 curated brush packs + Photoshop `.abr` version header parser with editable fallback preset.
- **Drag-and-Drop SVG + Lucide/FA Icon Importer:** Drop `.svg` files or insert built-in offline Lucide & FontAwesome-style icons alongside the Vector QR Code generator.
- **AI Pro Suite (Local On-Device Engine):** Procedural `Generative Fill`, pixel-level corner chroma-key `Remove BG`, and `2×/4× Super Resolve` upscaling.
- **Account, Preferences & Lifetime Billing (Sandbox Demo):** Email/OAuth 2.0 + 6-digit OTP verification, **English / हिन्दी** live UI switcher, default DPI/Color Space settings, and Lifetime One-Time Purchase checkout (`Stripe` / `Razorpay` / `Apple IAP` / `Google IAP`) with cryptographic idempotency key guard and webhook signature preview.
- **Android APK bumped to `versionCode 3` / `versionName "3.0.0"`.**

---

## [v2.0.0] — 2026-12-25
### Added
- **Units & Print/PPT Sizes:** Full `px`, `in`, `cm`, `mm`, `ft`, `pt` unit converter (`72 / 150 / 300 DPI`) with `PPT 16:9`, `PPT 4:3`, `A4 Print`, `US Letter`, `Card`, and `Banner 4×2 ft` presets.
- **Multi-Slide / Multi-Artboard Creation:** Create 1–20 slides/artboards in a single file; floating bottom switcher bar with `+` quick-add and mixed per-board sizes & `RGB`/`CMYK` color spaces.
- **Multi-Artboard Import:** Opening multi-page `.pdf`/`.ai`, multi-artboard `.psd`, multi-sheet `.xlsx`, multi-spread `.idml`, or `.af` restores all artboards cleanly.
- **Google Fonts Browser:** Built-in searchable catalog of 30 curated Google Fonts with one-click dynamic loading alongside local `.ttf/.otf/.woff/.woff2` import.
- **Versioned APK Releases:** Android `versionCode 2` / `versionName "2.0.0"`.

### Changed
- **Shadow-Free Artboard Canvas:** Removed drop shadow around artboards for an ultra-clean flat workspace.
- **Clean First-Launch Document Hub:** Starts empty with zero pre-loaded sample documents (`+ New Artboard` & `Open File` empty state).

---

## [v1.0.0] — 2026-12-24
### Added
- **First Android APK Release (`versionCode 1`, `com.iaadeshrai.symmetry`).**
- **Exact S-Vector App Icon & Splash Screen:** Adaptive vector icon, legacy PNG mipmaps (`mdpi`–`xxxhdpi`), `#EEF1F6` splash screen, and `#0055FF` web favicon.
- **Hardware-Accelerated Android Glass Blur:** Enabled `android:hardwareAccelerated="true"`, `LAYER_TYPE_HARDWARE`, and removed `filter: blur()` from entrance animations so `backdrop-filter` renders cleanly across Xiaomi Pad 5, HyperOS, MIUI, Samsung OneUI & Pixel WebViews.
- **Hollow Liquid Glass Eyedropper Ring:** Pixel-accurate `SVG → Canvas` sampling at 60fps with live transparent glass center and `#HEX` readout.
- **Modular Import/Export Engine:** Client-side parsers (`ag-psd`, `pdfjs-dist`, `jszip`), preflight warnings (`AI`, `PSD`, `EPS`, `PDF Interpret/Passthrough`), Batch Slices, Fidelity Report, TIFF 6.0 & multi-layer PSD export.
- **4 Mode Personas (`Sketch`, `Vector`, `Pixel`, `Layout`)** with `Canva AI` removed, main `TopBar` Align, single `TopGeometryBar` Snapping, `Symmetry Mirror Guide`, `Global Pantone (24)`, `Color History` on `+` only, Brush Import, and multi-finger gestures.
