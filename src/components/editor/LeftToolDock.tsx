import React, { useRef } from 'react';
import {
  SelectionPlus,
  Hash,
  Waypoints,
  Square,
  Circle,
  Star,
  Pencil,
  Gradient,
  TableIcon,
  Unite,
  Intersect,
  Type,
  Spline,
  ImagePlus,
  Ruler,
  Grid3x3,
  Crop,
  ZoomIn,
  Hand,
  Pipette,
  XCircle,
  Trash2,
  SlidersHorizontal,
  Knife,
  Lasso,
  Bandaids,
  Stamp,
  SunDim,
  Fire,
  DropHalfBottom,
  Aperture,
  Crosshair,
  Wand2,
  CursorClick,
  Scissors,
  Sparkles,
  CornersIn,
} from '../icons';
import type { StudioMode, ToolId } from '../../types/symmetry';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { DraggableBox } from './DraggableBox';

/** Exact Move Cursor, Overflow Dots, Fountain Pen, Eraser, Flood Fill, & Selection icons from user's uploaded SVG */
const SvgMoveIcon = () => (
  <svg viewBox="82 156.5 24 24" className="w-[21px] h-[21px] fill-current">
    <path d="M103.75 166.398C103.748 166.715 103.644 167.023 103.453 167.276C103.262 167.529 102.995 167.715 102.692 167.804L102.673 167.81L95.3603 169.858L93.3128 177.17L93.3072 177.189C93.2171 177.493 93.0319 177.76 92.7787 177.95C92.5255 178.141 92.2178 178.245 91.9009 178.247H91.8728C91.562 178.25 91.2583 178.155 91.0047 177.975C90.751 177.796 90.5605 177.541 90.46 177.247L84.3437 160.757C84.3417 160.752 84.3402 160.747 84.339 160.742C84.2476 160.477 84.2326 160.191 84.2956 159.917C84.3586 159.644 84.4971 159.393 84.6954 159.195C84.8936 158.996 85.1437 158.857 85.4172 158.793C85.6906 158.729 85.9765 158.744 86.2422 158.834L86.2572 158.839L102.75 164.957C103.048 165.059 103.306 165.254 103.486 165.513C103.666 165.773 103.759 166.083 103.75 166.398Z" />
  </svg>
);

const SvgDotsIcon = () => (
  <svg viewBox="80 197 24 24" className="w-[20px] h-[20px] fill-current">
    <path d="M94.625 209C94.625 209.519 94.471 210.027 94.1826 210.458C93.8942 210.89 93.4842 211.227 93.0045 211.425C92.5249 211.624 91.9971 211.676 91.4879 211.575C90.9787 211.473 90.511 211.223 90.1438 210.856C89.7767 210.489 89.5267 210.021 89.4254 209.512C89.3242 209.003 89.3761 208.475 89.5748 207.995C89.7735 207.516 90.11 207.106 90.5416 206.817C90.9733 206.529 91.4808 206.375 92 206.375C92.6962 206.375 93.3639 206.652 93.8562 207.144C94.3484 207.636 94.625 208.304 94.625 209ZM84.5 206.375C83.9808 206.375 83.4733 206.529 83.0416 206.817C82.61 207.106 82.2735 207.516 82.0748 207.995C81.8761 208.475 81.8242 209.003 81.9254 209.512C82.0267 210.021 82.2767 210.489 82.6438 210.856C83.011 211.223 83.4787 211.473 83.9879 211.575C84.4971 211.676 85.0249 211.624 85.5045 211.425C85.9842 211.227 86.3942 210.89 86.6826 210.458C86.971 210.027 87.125 209.519 87.125 209C87.125 208.304 86.8484 207.636 86.3562 207.144C85.8639 206.652 85.1962 206.375 84.5 206.375ZM99.5 206.375C98.9808 206.375 98.4733 206.529 98.0416 206.817C97.61 207.106 97.2735 207.516 97.0748 207.995C96.8761 208.475 96.8242 209.003 96.9254 209.512C97.0267 210.021 97.2767 210.489 97.6438 210.856C98.011 211.223 98.4787 211.473 98.9879 211.575C99.4971 211.676 100.025 211.624 100.505 211.425C100.984 211.227 101.394 210.89 101.683 210.458C101.971 210.027 102.125 209.519 102.125 209C102.125 208.655 102.057 208.314 101.925 207.995C101.793 207.677 101.6 207.388 101.356 207.144C101.112 206.9 100.823 206.707 100.505 206.575C100.186 206.443 99.8447 206.375 99.5 206.375Z" />
  </svg>
);

const SvgInkPenIcon = () => (
  <svg viewBox="80 241.6 24 24" className="w-[21px] h-[21px] fill-current">
    <path d="M102.25 245C102.25 244.801 102.171 244.61 102.03 244.47C101.89 244.329 101.699 244.25 101.5 244.25C97.3676 244.25 93.1273 248.91 90.7723 251.997C89.9312 251.739 89.0415 251.682 88.1745 251.831C87.3075 251.98 86.4875 252.329 85.7803 252.852C85.0731 253.376 84.4984 254.057 84.1024 254.843C83.7064 255.628 83.5001 256.495 83.5001 257.375C83.5001 260.27 81.6682 261.568 81.581 261.628C81.448 261.718 81.3473 261.848 81.2937 262C81.2401 262.151 81.2366 262.316 81.2835 262.469C81.3304 262.623 81.4253 262.757 81.5543 262.853C81.6833 262.948 81.8395 263 82.0001 263H89.1251C90.0047 263 90.8721 262.794 91.6575 262.398C92.4429 262.002 93.1245 261.427 93.6476 260.72C94.1706 260.013 94.5205 259.193 94.6692 258.326C94.8178 257.459 94.7611 256.569 94.5035 255.728C97.5907 253.373 102.25 249.133 102.25 245ZM92.1645 252.645C92.4857 252.229 92.801 251.837 93.1104 251.469C93.8676 251.98 94.5197 252.632 95.0313 253.39C94.6626 253.698 94.2704 254.014 93.8548 254.336C93.4177 253.659 92.8415 253.082 92.1645 252.645ZM96.1676 252.394C95.6014 251.595 94.904 250.898 94.1051 250.332C97.0845 247.094 99.3316 246.113 100.658 245.84C100.391 247.168 99.4048 249.415 96.1676 252.394Z" />
  </svg>
);

const SvgEraserIcon = () => (
  <svg viewBox="80.5 294 24 24" className="w-[21px] h-[21px] fill-current">
    <path d="M101.594 301.538L97.7125 297.656C97.2906 297.234 96.7183 296.997 96.1216 296.997C95.5249 296.997 94.9526 297.234 94.5306 297.656L83.4063 308.781C82.9843 309.203 82.7473 309.775 82.7473 310.372C82.7473 310.968 82.9843 311.541 83.4063 311.963L86.2244 314.781C86.2943 314.85 86.3774 314.906 86.4688 314.943C86.5601 314.981 86.6581 315 86.7569 315H100.75C100.949 315 101.14 314.921 101.28 314.78C101.421 314.64 101.5 314.449 101.5 314.25C101.5 314.051 101.421 313.86 101.28 313.72C101.14 313.579 100.949 313.5 100.75 313.5H92.8094L101.594 304.719C102.016 304.297 102.253 303.725 102.253 303.128C102.253 302.532 102.016 301.959 101.594 301.538ZM100.532 303.656L95.5 308.69L90.5603 303.75L95.5938 298.719C95.6634 298.65 95.7461 298.594 95.8372 298.557C95.9282 298.519 96.0258 298.499 96.1244 298.499C96.223 298.499 96.3206 298.519 96.4116 298.557C96.5027 298.594 96.5854 298.65 96.655 298.719L100.534 302.599C100.675 302.739 100.754 302.93 100.754 303.129C100.754 303.328 100.675 303.518 100.534 303.659L100.532 303.656Z" />
  </svg>
);

const SvgFloodFillIcon = () => (
  <svg viewBox="80.5 346 24 24" className="w-[21px] h-[21px] fill-current">
    <path d="M104.5 365.5C104.5 366.097 104.263 366.669 103.841 367.091C103.419 367.513 102.847 367.75 102.25 367.75C101.653 367.75 101.081 367.513 100.659 367.091C100.237 366.669 100 366.097 100 365.5C100 363.821 101.46 361.584 101.626 361.334C101.694 361.231 101.787 361.147 101.896 361.088C102.005 361.03 102.126 360.999 102.25 360.999C102.374 360.999 102.495 361.03 102.604 361.088C102.713 361.147 102.806 361.231 102.874 361.334C103.04 361.584 104.5 363.821 104.5 365.5ZM92.921 357.671C93.1323 357.46 93.251 357.173 93.251 356.874C93.251 356.575 93.1323 356.289 92.921 356.077C92.7096 355.866 92.423 355.747 92.1241 355.747C91.8252 355.747 91.5386 355.866 91.3272 356.077C91.1194 356.289 91.0037 356.575 91.0054 356.871C91.0071 357.168 91.1261 357.452 91.3363 357.662C91.5466 357.871 91.8311 357.989 92.1279 357.99C92.4247 357.991 92.7098 357.874 92.921 357.665V357.671ZM84.0297 347.719C83.889 347.579 83.6982 347.5 83.4992 347.5C83.3003 347.5 83.1095 347.579 82.9689 347.72C82.8283 347.861 82.7494 348.052 82.7495 348.25C82.7496 348.449 82.8287 348.64 82.9694 348.781L86.0256 351.837L87.086 350.781L84.0297 347.719ZM102.487 359.038C102.608 358.997 102.717 358.927 102.803 358.832C102.89 358.738 102.95 358.623 102.98 358.499C103.009 358.375 103.006 358.245 102.971 358.122C102.937 357.999 102.871 357.887 102.781 357.797L91.9535 346.969C91.8128 346.829 91.6221 346.75 91.4233 346.75C91.2245 346.75 91.0338 346.829 90.8931 346.969L87.086 350.781L90.8763 354.571C91.4308 354.271 92.0748 354.18 92.6906 354.316C93.3063 354.452 93.8527 354.804 94.2297 355.31C94.6067 355.815 94.7892 356.439 94.7439 357.068C94.6985 357.697 94.4283 358.289 93.9826 358.735C93.537 359.181 92.9457 359.451 92.3168 359.497C91.688 359.543 91.0636 359.361 90.5579 358.985C90.0522 358.608 89.6989 358.062 89.5627 357.447C89.4264 356.831 89.5163 356.187 89.816 355.632L86.0256 351.837L81.9063 355.954C81.4843 356.376 81.2473 356.948 81.2473 357.544C81.2473 358.141 81.4843 358.713 81.9063 359.135L89.8647 367.094C90.2867 367.516 90.8589 367.753 91.4556 367.753C92.0524 367.753 92.6246 367.516 93.0466 367.094L100.405 359.735L102.487 359.038Z" />
  </svg>
);

const SvgSelectionIcon = () => (
  <svg viewBox="80.5 398 24 24" className="w-[21px] h-[21px] fill-current">
    <path d="M90.25 401.75C90.25 401.551 90.329 401.36 90.4697 401.22C90.6103 401.079 90.8011 401 91 401H94C94.1989 401 94.3897 401.079 94.5303 401.22C94.671 401.36 94.75 401.551 94.75 401.75C94.75 401.949 94.671 402.14 94.5303 402.28C94.3897 402.421 94.1989 402.5 94 402.5H91C90.8011 402.5 90.6103 402.421 90.4697 402.28C90.329 402.14 90.25 401.949 90.25 401.75ZM94 417.5H91C90.8011 417.5 90.6103 417.579 90.4697 417.72C90.329 417.86 90.25 418.051 90.25 418.25C90.25 418.449 90.329 418.64 90.4697 418.78C90.6103 418.921 90.8011 419 91 419H94C94.1989 419 94.3897 418.921 94.5303 418.78C94.671 418.64 94.75 418.449 94.75 418.25C94.75 418.051 94.671 417.86 94.5303 417.72C94.3897 417.579 94.1989 417.5 94 417.5ZM100 401H97.75C97.5511 401 97.3603 401.079 97.2197 401.22C97.079 401.36 97 401.551 97 401.75C97 401.949 97.079 402.14 97.2197 402.28C97.3603 402.421 97.5511 402.5 97.75 402.5H100V404.75C100 404.949 100.079 405.14 100.22 405.28C100.36 405.421 100.551 405.5 100.75 405.5C100.949 405.5 101.14 405.421 101.28 405.28C101.421 405.14 101.5 404.949 101.5 404.75V402.5C101.5 402.102 101.342 401.721 101.061 401.439C100.779 401.158 100.398 401 100 401ZM100.75 407.75C100.551 407.75 100.36 407.829 100.22 407.97C100.079 408.11 100 408.301 100 408.5V411.5C100 411.699 100.079 411.89 100.22 412.03C100.36 412.171 100.551 412.25 100.75 412.25C100.949 412.25 101.14 412.171 101.28 412.03C101.421 411.89 101.5 411.699 101.5 411.5V408.5C101.5 408.301 101.421 408.11 101.28 407.97C101.14 407.829 100.949 407.75 100.75 407.75ZM100.75 414.5C100.551 414.5 100.36 414.579 100.22 414.72C100.079 414.86 100 415.051 100 415.25V417.5H97.75C97.5511 417.5 97.3603 417.579 97.2197 417.72C97.079 417.86 97 418.051 97 418.25C97 418.449 97.079 418.64 97.2197 418.78C97.3603 418.921 97.5511 419 97.75 419H100C100.398 419 100.779 418.842 101.061 418.561C101.342 418.279 101.5 417.898 101.5 417.5V415.25C101.5 415.051 101.421 414.86 101.28 414.72C101.14 414.579 100.949 414.5 100.75 414.5ZM84.25 412.25C84.4489 412.25 84.6397 412.171 84.7803 412.03C84.921 411.89 85 411.699 85 411.5V408.5C85 408.301 84.921 408.11 84.7803 407.97C84.6397 407.829 84.4489 407.75 84.25 407.75C84.0511 407.75 83.8603 407.829 83.7197 407.97C83.579 408.11 83.5 408.301 83.5 408.5V411.5C83.5 411.699 83.579 411.89 83.7197 412.03C83.8603 412.171 84.0511 412.25 84.25 412.25ZM87.25 417.5H85V415.25C85 415.051 84.921 414.86 84.7803 414.72C84.6397 414.579 84.4489 414.5 84.25 414.5C84.0511 414.5 83.8603 414.579 83.7197 414.72C83.579 414.86 83.5 415.051 83.5 415.25V417.5C83.5 417.898 83.658 418.279 83.9393 418.561C84.2206 418.842 84.6022 419 85 419H87.25C87.4489 419 87.6397 418.921 87.7803 418.78C87.921 418.64 88 418.449 88 418.25C88 418.051 87.921 417.86 87.7803 417.72C87.6397 417.579 87.4489 417.5 87.25 417.5ZM84.25 405.5C84.4489 405.5 84.6397 405.421 84.7803 405.28C84.921 405.14 85 404.949 85 404.75V402.5H87.25C87.4489 402.5 87.6397 402.421 87.7803 402.28C87.921 402.14 88 401.949 88 401.75C88 401.551 87.921 401.36 87.7803 401.22C87.6397 401.079 87.4489 401 87.25 401H85C84.6022 401 84.2206 401.158 83.9393 401.439C83.658 401.721 83.5 402.102 83.5 402.5V404.75C83.5 404.949 83.579 405.14 83.7197 405.28C83.8603 405.421 84.0511 405.5 84.25 405.5ZM97.75 414.5V405.5C97.75 405.301 97.671 405.11 97.5303 404.97C97.3897 404.829 97.1989 404.75 97 404.75H88C87.8011 404.75 87.6103 404.829 87.4697 404.97C87.329 405.11 87.25 405.301 87.25 405.5V414.5C87.25 414.699 87.329 414.89 87.4697 415.03C87.6103 415.171 87.8011 415.25 88 415.25H97C97.1989 415.25 97.3897 415.171 97.5303 415.03C97.671 414.89 97.75 414.699 97.75 414.5Z" />
  </svg>
);

const MODE_TOOLS: Record<StudioMode, ToolId[]> = {
  sketch: ['move', 'brush', 'pencil', 'eraser', 'floodFill', 'marquee', 'artboard', 'frame', 'rect', 'ellipse', 'eyedropper', 'hand', 'zoom'],
  vector: ['move', 'node', 'pointTransform', 'contour', 'corner', 'pen', 'pencil', 'brush', 'knife', 'gradient', 'transparency', 'floodFill', 'rect', 'ellipse', 'star', 'builder', 'artboard', 'frame', 'width', 'blend', 'text', 'textPath', 'placeImage', 'eyedropper', 'eraser', 'hand', 'zoom'],
  pixel: ['move', 'brush', 'eraser', 'floodFill', 'marquee', 'artboard', 'frame', 'crop', 'selBrush', 'lasso', 'mixerBrush', 'inpaint', 'cloneStamp', 'patch', 'healing', 'dodge', 'burn', 'sponge', 'meshWarp', 'placeImage', 'eyedropper', 'hand', 'zoom'],
  retouch: ['move', 'inpaint', 'healing', 'dodge', 'crop', 'cloneStamp', 'patch', 'burn', 'sponge', 'meshWarp', 'marquee', 'lasso', 'selBrush', 'placeImage', 'eyedropper', 'hand', 'zoom'],
  layout: ['move', 'text', 'table', 'frame', 'artboard', 'textPath', 'placeImage', 'rect', 'ellipse', 'measure', 'perspective', 'crop', 'hand', 'zoom'],
  create: ['move', 'artboard', 'frame', 'rect', 'ellipse', 'text', 'placeImage', 'hand', 'zoom'],
  typography: ['move', 'text', 'textPath', 'table', 'frame', 'artboard', 'rect', 'measure', 'eyedropper', 'hand', 'zoom'],
  slice: ['move', 'crop', 'artboard', 'frame', 'measure', 'hand', 'zoom'],
};

const TOOLS: { id: ToolId; label: string; icon: React.ReactNode }[] = [
  { id: 'move', label: 'Move / Select', icon: <SvgMoveIcon /> },
  { id: 'artboard', label: 'Artboard Tool (Drag to Create)', icon: <SelectionPlus className="w-[18px] h-[18px]" /> },
  { id: 'frame', label: 'Frame Tool (# Container)', icon: <Hash className="w-[18px] h-[18px]" /> },
  { id: 'node', label: 'Node / Vector Edit', icon: <Waypoints className="w-[18px] h-[18px]" /> },
  { id: 'pointTransform', label: 'Point Transform Tool', icon: <Crosshair className="w-[17px] h-[17px]" /> },
  { id: 'corner', label: 'Corner Radius Tool', icon: <CornersIn className="w-[17px] h-[17px]" /> },
  { id: 'contour', label: 'Contour Offset Tool', icon: <Intersect className="w-[17px] h-[17px]" /> },
  { id: 'pen', label: 'Pen Tool', icon: <SvgInkPenIcon /> },
  { id: 'pencil', label: 'Pencil', icon: <Pencil className="w-[17px] h-[17px]" /> },
  { id: 'brush', label: 'Brush / Path Brush', icon: <SvgInkPenIcon /> },
  { id: 'knife', label: 'Knife Split Tool', icon: <Knife className="w-[17px] h-[17px]" /> },
  { id: 'blend', label: 'Vector Blend Tool', icon: <Aperture className="w-[17px] h-[17px]" /> },
  { id: 'floodFill', label: 'Vector Flood Fill', icon: <SvgFloodFillIcon /> },
  { id: 'transparency', label: 'Transparency Tool', icon: <DropHalfBottom className="w-[17px] h-[17px]" /> },
  { id: 'width', label: 'Stroke Width Tool', icon: <SlidersHorizontal className="w-[17px] h-[17px]" /> },
  { id: 'gradient', label: 'Fill / Gradient Tool', icon: <Gradient className="w-[17px] h-[17px]" /> },
  { id: 'selBrush', label: 'Selection Brush / Object', icon: <CursorClick className="w-[17px] h-[17px]" /> },
  { id: 'marquee', label: 'Marquee Selection', icon: <SvgSelectionIcon /> },
  { id: 'lasso', label: 'Lasso Selection', icon: <Lasso className="w-[17px] h-[17px]" /> },
  { id: 'mixerBrush', label: 'Mixer Brush', icon: <Sparkles className="w-[17px] h-[17px]" /> },
  { id: 'inpaint', label: 'Inpainting Brush', icon: <Wand2 className="w-[17px] h-[17px]" /> },
  { id: 'cloneStamp', label: 'Clone Stamp', icon: <Stamp className="w-[17px] h-[17px]" /> },
  { id: 'patch', label: 'Patch Tool', icon: <Scissors className="w-[17px] h-[17px]" /> },
  { id: 'healing', label: 'Healing Brush', icon: <Bandaids className="w-[17px] h-[17px]" /> },
  { id: 'dodge', label: 'Dodge (Lighten)', icon: <SunDim className="w-[17px] h-[17px]" /> },
  { id: 'burn', label: 'Burn (Darken)', icon: <Fire className="w-[17px] h-[17px]" /> },
  { id: 'sponge', label: 'Sponge (Saturation)', icon: <DropHalfBottom className="w-[17px] h-[17px]" /> },
  { id: 'meshWarp', label: 'Perspective / Mesh Warp', icon: <Grid3x3 className="w-[17px] h-[17px]" /> },
  { id: 'rect', label: 'Rectangle', icon: <Square className="w-[17px] h-[17px]" /> },
  { id: 'ellipse', label: 'Ellipse', icon: <Circle className="w-[17px] h-[17px]" /> },
  { id: 'star', label: 'Star Tool', icon: <Star className="w-[17px] h-[17px]" /> },
  { id: 'table', label: 'Table Grid Tool', icon: <TableIcon className="w-[17px] h-[17px]" /> },
  { id: 'builder', label: 'Shape Builder (Union)', icon: <Unite className="w-[17px] h-[17px]" /> },
  { id: 'text', label: 'Artistic Text', icon: <Type className="w-[17px] h-[17px]" /> },
  { id: 'textPath', label: 'Text on Path', icon: <Spline className="w-[17px] h-[17px]" /> },
  { id: 'placeImage', label: 'Place Image', icon: <ImagePlus className="w-[17px] h-[17px]" /> },
  { id: 'measure', label: 'Measure / Ruler', icon: <Ruler className="w-[17px] h-[17px]" /> },
  { id: 'eyedropper', label: 'Eyedropper', icon: <Pipette className="w-[17px] h-[17px]" /> },
  { id: 'perspective', label: 'Toggle Grid Overlay', icon: <Grid3x3 className="w-[17px] h-[17px]" /> },
  { id: 'crop', label: 'Crop / Frame', icon: <Crop className="w-[17px] h-[17px]" /> },
  { id: 'eraser', label: 'Eraser', icon: <SvgEraserIcon /> },
  { id: 'hand', label: 'Pan Canvas', icon: <Hand className="w-[17px] h-[17px]" /> },
  { id: 'zoom', label: 'Zoom', icon: <ZoomIn className="w-[17px] h-[17px]" /> },
];

export const LeftToolDock: React.FC = () => {
  const {
    mode,
    activeTool,
    setTool,
    selectedLayerId,
    selectedLayerIds,
    setSelectedLayer,
    requestDeleteSelectedLayers,
    openPanel,
    applyBooleanOp,
    knifeSplitSelectedLayer,
    blendLayersAction,
    updateLayer,
    primaryColor,
    docs,
    activeDocId,
    viewport,
    setViewport,
    importImageLayer,
    showToast,
    floats,
    setFloatOffset,
  } = useSymmetryStore();
  const imgInputRef = useRef<HTMLInputElement>(null);
  const fullIds = MODE_TOOLS[mode];
  const visibleTools = fullIds
    .map((id) => TOOLS.find((t) => t.id === id))
    .filter((t): t is (typeof TOOLS)[number] => Boolean(t));

  const handleToolClick = (id: ToolId) => {
    if (id === 'artboard') {
      setTool('artboard');
      showToast('Drag anywhere on canvas to create a custom Artboard');
      return;
    }
    if (id === 'frame') {
      setTool('frame');
      showToast('Drag inside an Artboard to create a Frame (#)');
      return;
    }
    if (id === 'placeImage') {
      imgInputRef.current?.click();
      return;
    }
    if (id === 'perspective') {
      setViewport({ showGrid: !viewport.showGrid });
      showToast(viewport.showGrid ? 'Grid hidden' : 'Grid visible');
      return;
    }
    if (id === 'builder') {
      if (selectedLayerId) applyBooleanOp('add');
      else showToast('Select a shape to build/combine geometry');
      return;
    }
    if (id === 'width') {
      openPanel('stroke');
      setTool('width');
      return;
    }
    if (id === 'brush') {
      setTool('brush');
      openPanel('brushes');
      return;
    }
    if (id === 'knife') {
      knifeSplitSelectedLayer();
      return;
    }
    if (id === 'blend') {
      blendLayersAction();
      return;
    }
    if (id === 'floodFill') {
      const doc = docs.find((d) => d.id === activeDocId);
      if (doc && selectedLayerId) {
        updateLayer(selectedLayerId, { fill: primaryColor === 'none' ? '#94FF9B' : primaryColor }, true, 'Vector Flood Fill');
        showToast(`Flood filled with ${primaryColor}`);
      } else {
        openPanel('colour');
        showToast('Select a shape or drag ColorDrop to fill');
      }
      return;
    }
    if (id === 'transparency') {
      openPanel('appearance');
      showToast('Adjust Opacity & Blend in Appearance');
      return;
    }
    if (id === 'meshWarp') {
      openPanel('adjust');
      showToast('Tune Perspective / Skew Warp in Adjustments');
      return;
    }
    if (['dodge', 'burn', 'sponge', 'inpaint', 'healing', 'patch', 'cloneStamp'].includes(id)) {
      const doc = docs.find((d) => d.id === activeDocId);
      const lyr = doc?.layers.find((l) => l.id === selectedLayerId);
      if (lyr && id === 'dodge') {
        updateLayer(lyr.id, { fx: { ...lyr.fx, brightness: Math.min(150, (lyr.fx.brightness ?? 100) + 12) } }, true, 'Dodge +12%');
        showToast('Dodge: lightened layer');
      } else if (lyr && id === 'burn') {
        updateLayer(lyr.id, { fx: { ...lyr.fx, brightness: Math.max(50, (lyr.fx.brightness ?? 100) - 12) } }, true, 'Burn -12%');
        showToast('Burn: darkened layer');
      } else if (lyr && id === 'sponge') {
        updateLayer(lyr.id, { fx: { ...lyr.fx, saturate: Math.min(200, (lyr.fx.saturate ?? 100) + 18) } }, true, 'Sponge +18%');
        showToast('Sponge: boosted saturation');
      } else {
        openPanel('adjust');
        showToast(`${TOOLS.find((t) => t.id === id)?.label || id} active`);
      }
      setTool(id);
      return;
    }
    setTool(id);
    if (id === 'corner') showToast('Tap any rectangle to round corners (+12px)');
    if (id === 'contour') showToast('Tap any shape to expand stroke contour');
    if (id === 'gradient') showToast('Tap any shape to apply a linear gradient');
    if (id === 'table') showToast('Click artboard to place a 3×3 vector table');
    if (id === 'measure') showToast('Click two points on canvas to measure distance');
  };

  const onPlaceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new window.Image();
      img.onload = () => importImageLayer(dataUrl, file.name.replace(/\.[^.]+$/, ''), img.naturalWidth, img.naturalHeight);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const topTool = visibleTools[0];
  const restTools = visibleTools.slice(1);
  const renderToolBtn = (t: (typeof TOOLS)[number]) => {
    const active = activeTool === t.id;
    return (
      <button
        key={t.id}
        onClick={() => handleToolClick(t.id)}
        title={t.label}
        className={`w-10 h-10 aspect-square rounded-full flex items-center justify-center shrink-0 transition-all duration-150 active:scale-90 ${
          active
            ? 'sym-active-mint'
            : 'sym-frame-icon hover:bg-black/5'
        }`}
      >
        {t.icon}
      </button>
    );
  };

  return (
    <DraggableBox
      offset={floats.leftDock}
      onChange={(p) => setFloatOffset('leftDock', p)}
      className="fixed left-3 top-[68px] z-30 flex flex-col max-h-[calc(100vh-84px)] min-h-0"
    >
      <input ref={imgInputRef} type="file" accept="image/*" onChange={onPlaceImage} className="hidden" />
      <aside className="sym-glass-frame w-[48px] flex-1 min-h-0 rounded-[24px] p-1 flex flex-col items-center gap-0.5 overflow-y-auto overflow-x-hidden sym-scroll-none animate-sym-slide-left">
        {/* Top Hero Tool (Move Cursor) */}
        {topTool && renderToolBtn(topTool)}

        {/* Exact SVG 3-Dot Static Separator (pure visual divider, not a button!) */}
        <div
          aria-hidden="true"
          className="sym-dots-icon w-10 h-5 flex items-center justify-center shrink-0 pointer-events-none select-none"
        >
          <SvgDotsIcon />
        </div>

        {/* All Tools for Active Top Studio Mode */}
        {restTools.map(renderToolBtn)}

        {/* Selection Actions */}
        <div className="w-6 h-px bg-current opacity-15 my-1 shrink-0" />
        <button
          onClick={() => setSelectedLayer(null)}
          title="Deselect"
          disabled={!selectedLayerId}
          className="w-9 h-9 rounded-full flex items-center justify-center sym-frame-icon hover:bg-black/5 disabled:opacity-30 transition shrink-0"
        >
          <XCircle className="w-4 h-4" />
        </button>
        <button
          onClick={() => (selectedLayerId || selectedLayerIds.length > 0) && requestDeleteSelectedLayers()}
          title={selectedLayerIds.length > 1 ? `Delete ${selectedLayerIds.length} Layers` : 'Delete Selected Layer'}
          disabled={!selectedLayerId && selectedLayerIds.length === 0}
          className="w-9 h-9 rounded-full flex items-center justify-center sym-frame-icon hover:text-rose-500 hover:bg-rose-500/15 disabled:opacity-30 transition shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </aside>
    </DraggableBox>
  );
};
