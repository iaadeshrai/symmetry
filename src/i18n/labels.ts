export type LanguageMode = 'en' | 'hi';

export interface UiLabels {
  brand: string;
  openDocs: string;
  learn: string;
  myTemplates: string;
  newArtboard: string;
  importFile: string;
  settings: string;
  help: string;
  profile: string;
  modes: {
    sketch: string;
    vector: string;
    pixel: string;
    retouch: string;
    layout: string;
    create: string;
    typography: string;
    slice: string;
  };
  panels: {
    create: string;
    layers: string;
    colour: string;
    swatches: string;
    stroke: string;
    appearance: string;
    typography: string;
    brushes: string;
    adjust: string;
    fx: string;
    assets: string;
    history: string;
    slice: string;
    export: string;
    masterPages: string;
  };
  common: {
    day: string;
    night: string;
    undo: string;
    redo: string;
    align: string;
    grid: string;
    bleed: string;
    snap: string;
    fitScreen: string;
    resetTools: string;
    docHub: string;
    exitFullscreen: string;
    duplicateScreen: string;
    masterPages: string;
    language: string;
    defaultDpi: string;
    defaultColorSpace: string;
  };
}

export const UI_LABELS: Record<LanguageMode, UiLabels> = {
  en: {
    brand: 'Symmetry',
    openDocs: 'Open Docs',
    learn: 'Learn',
    myTemplates: 'My Templates',
    newArtboard: 'New Artboard',
    importFile: 'Import File',
    settings: 'Settings',
    help: 'Help',
    profile: 'Account & Billing',
    modes: {
      sketch: 'Sketching',
      vector: 'Vector',
      pixel: 'Pixel View',
      retouch: 'Retouching',
      layout: 'Layout',
      create: 'Create',
      typography: 'Type',
      slice: 'Slice',
    },
    panels: {
      create: 'Create & Pages',
      layers: 'Layers',
      colour: 'Colors',
      swatches: 'Swatches',
      stroke: 'Stroke',
      appearance: 'Appearance',
      typography: 'Typography',
      brushes: 'Brushes & Scale',
      adjust: 'Adjust & Color',
      fx: 'FX Effects',
      assets: 'Assets, Icons & QR',
      history: 'History',
      slice: 'Slices & Export',
      export: 'Import / Export',
      masterPages: 'Master Pages',
    },
    common: {
      day: 'Day',
      night: 'Night',
      undo: 'Undo',
      redo: 'Redo',
      align: 'Align',
      grid: 'Grid',
      bleed: 'Bleed',
      snap: 'Snap',
      fitScreen: 'Fit to Screen',
      resetTools: 'Reset Tool Positions',
      docHub: 'Document Hub',
      exitFullscreen: 'Exit Full Screen',
      duplicateScreen: 'Duplicate Screen',
      masterPages: 'Master Pages',
      language: 'Language',
      defaultDpi: 'Default DPI',
      defaultColorSpace: 'Color Space',
    },
  },
  hi: {
    brand: 'सिमेट्री',
    openDocs: 'फ़ाइलें',
    learn: 'सीखें',
    myTemplates: 'टेम्पलेट्स',
    newArtboard: 'नया आर्टबोर्ड',
    importFile: 'फ़ाइल इम्पोर्ट',
    settings: 'सेटिंग्स',
    help: 'सहायता',
    profile: 'खाता और बिलिंग',
    modes: {
      sketch: 'स्केचिंग',
      vector: 'वेक्टर',
      pixel: 'पिक्सेल व्यू',
      retouch: 'रीटचिंग',
      layout: 'लेआउट',
      create: 'क्रिएट',
      typography: 'टाइप',
      slice: 'स्लाइस',
    },
    panels: {
      create: 'क्रिएट और पेज',
      layers: 'लेयर्स',
      colour: 'रंग',
      swatches: 'स्वॉचेस',
      stroke: 'स्ट्रोक',
      appearance: 'दिखावट',
      typography: 'टाइपोग्राफी',
      brushes: 'ब्रश और स्केल',
      adjust: 'फोटो और रंग',
      fx: 'FX इफ़ेक्ट्स',
      assets: 'एसेट्स, आइकन व QR',
      history: 'हिस्ट्री',
      slice: 'स्लाइस व एक्सपोर्ट',
      export: 'इम्पोर्ट / एक्सपोर्ट',
      masterPages: 'मास्टर पेज',
    },
    common: {
      day: 'डे',
      night: 'नाइट',
      undo: 'अनडू',
      redo: 'रीडू',
      align: 'अलाइन',
      grid: 'ग्रिड',
      bleed: 'ब्लीड',
      snap: 'स्नैप',
      fitScreen: 'स्क्रीन पर फिट',
      resetTools: 'टूल रीसेट करें',
      docHub: 'होम हब',
      exitFullscreen: 'फ़ुल स्क्रीन बंद करें',
      duplicateScreen: 'स्क्रीन डुप्लिकेट करें',
      masterPages: 'मास्टर पेज',
      language: 'भाषा',
      defaultDpi: 'डिफ़ॉल्ट DPI',
      defaultColorSpace: 'कलर स्पेस',
    },
  },
};
