# Symmetry — Creative Design Studio

A modern multi-mode vector illustration, sketching, photo editing & editorial layout studio for **Android tablets/phones** and the **Web**, inspired by Affinity iPad Studio & Procreate Liquid Glass.

**Created by [@iaadeshrai](https://github.com/iaadeshrai)** · Default Accent: `#0055FF` · Font: `Manrope` · Icons: `Phosphor Icons`

---

## ✨ Key Features

- **4 Dedicated Mode Personas** *(auto-adapting Left Dock, Top Geometry Bar & Right Inspector)*:
  - **Sketch:** Live **Symmetry Mirror Guide** (`Off` / `V-Mir` / `H-Mir` / `4×`), Brush Studio, Brush Importer (`.symbrush`, `.json`, PNG/SVG stamp tips), Save/Export custom brushes.
  - **Vector:** Boolean Geometry (`Add`, `Subtract`, `Intersect`, `Xor`, `Divide`), `Node`, `Corner`, `Contour`, `Pen`, `Stroke Width`, `Linear Gradient`, `Table Grid`, `Shape Builder`, `Measure/Ruler`, and `Insert Behind / Top / Inside`.
  - **Pixel:** Photo & Color Balance (`Cyan/Red`, `Mag/Grn`, `Yel/Blue`), **Auto Enhance**, 9 Color Grade presets, Warmth, Soft Blur, Blend Mode & Opacity, Flip/Fit.
  - **Layout:** Affinity-style **Character & Paragraph** studio, **Google Fonts Browser (30+ curated fonts)**, Local Font Importer (`.ttf`, `.otf`, `.woff`, `.woff2`), 6-way Artboard Align, and `Convert to Curved Arc` / `Straighten Text`.
- **Multi-Artboard & PPT Slide Decks + Units:**
  - Multiple independent artboards inside a single file with mixed sizes and color spaces (`RGB` / `CMYK`).
  - Units: **`px`**, **`in`**, **`cm`**, **`mm`**, **`ft`**, **`pt`** (`72 / 150 / 300 DPI`).
  - Presets: `PPT 16:9`, `PPT 4:3`, `A4 Print (210×297 mm)`, `US Letter`, `Banner (4×2 ft)`, `Card (3.5×2 in)`, `Square Post`, `Story 9:16`.
- **Global Pantone Spot Colors:**
  - 24 built-in PMS spot swatches with live CMYK readouts, search, ColorDrop dragging, custom `+ Global`, and all-board `Sync`.
- **Liquid Glass UI & Hardware-Accelerated Android Blur:**
  - Pre-tuned Day Glass default (`Angle -41°`, `Light 12%`, `Refraction 100`, `Depth 88`, `Dispersion 36`, `Frost 25`, `Splay 28`, `Stroke 0`).
  - Live hollow **Optical Glass Eyedropper Ring** powered by pixel-accurate `SVG → Canvas` sampling.
  - Explicitly hardware-accelerated (`android:hardwareAccelerated="true"`, `LAYER_TYPE_HARDWARE`) for Xiaomi Pad 5, MIUI/HyperOS, Samsung OneUI & Pixel WebViews.
- **Full Import / Export File Engine:**
  - **Open & Place (Embedded / Linked)** with preflight validation warnings, PDF `Interpret` vs `Passthrough`, progress bar & cancellation.
  - Real offline client-side parsers: **`.af` / `.aftemplate` / `.json`**, **`.svg`**, **`.psd` / `.psb`** (`ag-psd`), **`.pdf` / PDF-compatible `.ai`** (`pdfjs-dist` with bundled offline worker), **`.docx`**, **`.xlsx`** (multi-sheet!), **`.idml`** (multi-spread!), **`.rtf`**, **`.dxf`**, **`.tiff`**, **`.eps`**, **`.png` / `.jpg` / `.webp` / `.gif`**.
  - **Export Studio & Batch Slices:** `.af`, `.pdf` (Print 1.4 with bleed & crop marks), `.svg`, `.eps`, `.psd` (multi-layer), `.png`, `.jpg`, `.webp`, `.tiff` (Baseline 6.0 binary).
- **Multi-Touch Gestures:** `2-Finger Tap` (Undo), `3-Finger Tap` (Redo), `4-Finger Tap / F` (Full Screen Zen Mode), `2-Finger Pinch` (Zoom & Pan), `Press & Hold (0.45s)` (Select Layer).

---

## 📦 Releases

Check the **[Releases](https://github.com/iaadeshrai/symmetry/releases)** page for versioned downloads:
- **`v2.0.0`** — Clean Document Hub, shadow-free artboard, `px/in/cm/mm/ft/pt` units, PPT multi-slide decks, Google Fonts browser, multi-artboard import (`PDF/AI/PSD/IDML/XLSX/AF`).
- **`v1.0.0`** — First public APK release with `#0055FF` Liquid Glass UI, S-vector launcher icon, pixel Eyedropper glass ring, and core studio tools.

---

## 🛠 Local Development & Android Build

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck    # TypeScript verification
npm run build        # Production web bundle -> dist/
npx cap sync android # Sync assets into Capacitor Android project
```

To build the debug APK:
```bash
cd android
./gradlew assembleDebug
```
Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
