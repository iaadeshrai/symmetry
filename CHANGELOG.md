# Changelog

All notable releases of **Symmetry — Creative Design Studio** by [@iaadeshrai](https://github.com/iaadeshrai).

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
