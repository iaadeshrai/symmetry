import React from 'react';

interface SymmetryMarkProps {
  size?: number;
  className?: string;
}

/** Exact Symmetry standalone vector mark (viewBox 0 0 379 556) with -45° / 80% Glass inner highlight & Depth 77 shading */
export const SymmetryMark: React.FC<SymmetryMarkProps> = ({
  size = 24,
  className = '',
}) => {
  const height = size;
  const width = Math.round((379 / 556) * size);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 379 556"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ filter: 'drop-shadow(0 3px 10px var(--sym-primary-glow))' }}
    >
      <g filter="url(#sym_glass_s_45)">
        <path
          d="M21.1336 455.2C-19.6664 388 -0.466362 307.2 70.7336 300C72.3336 300 74.7336 300 76.3336 300C123.533 300 157.133 356 175.533 356C177.133 356 179.533 355.2 181.133 353.6C217.133 317.6 36.3336 248 36.3336 140C36.3336 52 101.933 0 215.533 0C303.533 0 340.333 45.6 325.933 84C319.533 101.6 303.533 106.4 284.333 106.4C259.533 106.4 229.133 97.6 208.333 96C205.133 96 202.733 96 200.333 96C169.133 96 152.333 112.8 159.533 140C175.533 204 381.133 261.6 378.733 407.2C377.133 505.6 297.933 555.2 225.133 555.2H196.333C113.133 555.2 51.5336 504.8 21.1336 455.2Z"
          style={{ fill: 'var(--sym-primary, #58EEFF)' }}
        />
      </g>
      <defs>
        <filter id="sym_glass_s_45" x="-12" y="-12" width="402" height="580" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          {/* -26° top-angled 90% white specular catch-light */}
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dx="3" dy="7" />
          <feGaussianBlur stdDeviation="8" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.90 0" />
          <feBlend mode="normal" in2="shape" result="specLight" />
          {/* Depth 80 bottom convex shade */}
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha2" />
          <feOffset dx="-4" dy="-9" />
          <feGaussianBlur stdDeviation="10" />
          <feComposite in2="hardAlpha2" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0.06 0 0 0 0 0.12 0 0 0 0.48 0" />
          <feBlend mode="normal" in2="specLight" result="convexGlass" />
        </filter>
      </defs>
    </svg>
  );
};
