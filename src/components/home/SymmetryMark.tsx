import React from 'react';

interface SymmetryMarkProps {
  size?: number;
  className?: string;
}

/** Exact Symmetry standalone vector mark (viewBox 0 0 379 556) — razor-sharp crisp vector, zero glow/blur */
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
    >
      <path
        d="M21.1336 455.2C-19.6664 388 -0.466362 307.2 70.7336 300C72.3336 300 74.7336 300 76.3336 300C123.533 300 157.133 356 175.533 356C177.133 356 179.533 355.2 181.133 353.6C217.133 317.6 36.3336 248 36.3336 140C36.3336 52 101.933 0 215.533 0C303.533 0 340.333 45.6 325.933 84C319.533 101.6 303.533 106.4 284.333 106.4C259.533 106.4 229.133 97.6 208.333 96C205.133 96 202.733 96 200.333 96C169.133 96 152.333 112.8 159.533 140C175.533 204 381.133 261.6 378.733 407.2C377.133 505.6 297.933 555.2 225.133 555.2H196.333C113.133 555.2 51.5336 504.8 21.1336 455.2Z"
        style={{ fill: 'var(--sym-primary, #94FF9B)' }}
      />
    </svg>
  );
};
