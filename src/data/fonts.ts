/**
 * Centralized FREE Google Fonts Catalog for Symmetry Design Studio.
 * Shared across TypographyPanel, LayoutTextBar, and dynamic font loader.
 */
export interface FreeFontEntry {
  name: string;
  family: string;
  category: 'Sans' | 'Serif' | 'Display' | 'Script' | 'Mono';
}

export const FREE_GOOGLE_FONTS: FreeFontEntry[] = [
  // Sans
  { name: 'Manrope', family: '"Manrope", sans-serif', category: 'Sans' },
  { name: 'Inter', family: '"Inter", sans-serif', category: 'Sans' },
  { name: 'Poppins', family: '"Poppins", sans-serif', category: 'Sans' },
  { name: 'Montserrat', family: '"Montserrat", sans-serif', category: 'Sans' },
  { name: 'Plus Jakarta Sans', family: '"Plus Jakarta Sans", sans-serif', category: 'Sans' },
  { name: 'Outfit', family: '"Outfit", sans-serif', category: 'Sans' },
  { name: 'DM Sans', family: '"DM Sans", sans-serif', category: 'Sans' },
  { name: 'Space Grotesk', family: '"Space Grotesk", sans-serif', category: 'Sans' },
  { name: 'Sora', family: '"Sora", sans-serif', category: 'Sans' },
  { name: 'Raleway', family: '"Raleway", sans-serif', category: 'Sans' },
  { name: 'Nunito', family: '"Nunito", sans-serif', category: 'Sans' },
  { name: 'Roboto', family: '"Roboto", sans-serif', category: 'Sans' },

  // Serif
  { name: 'Instrument Serif', family: '"Instrument Serif", Georgia, serif', category: 'Serif' },
  { name: 'Playfair Display', family: '"Playfair Display", Georgia, serif', category: 'Serif' },
  { name: 'Cormorant Garamond', family: '"Cormorant Garamond", Georgia, serif', category: 'Serif' },
  { name: 'Lora', family: '"Lora", Georgia, serif', category: 'Serif' },
  { name: 'Merriweather', family: '"Merriweather", Georgia, serif', category: 'Serif' },
  { name: 'Libre Baskerville', family: '"Libre Baskerville", Georgia, serif', category: 'Serif' },

  // Display
  { name: 'Syne', family: '"Syne", sans-serif', category: 'Display' },
  { name: 'Bebas Neue', family: '"Bebas Neue", sans-serif', category: 'Display' },
  { name: 'Oswald', family: '"Oswald", sans-serif', category: 'Display' },
  { name: 'Archivo Black', family: '"Archivo Black", sans-serif', category: 'Display' },
  { name: 'Righteous', family: '"Righteous", sans-serif', category: 'Display' },
  { name: 'Anton', family: '"Anton", sans-serif', category: 'Display' },

  // Script
  { name: 'Pacifico', family: '"Pacifico", cursive', category: 'Script' },
  { name: 'Caveat', family: '"Caveat", cursive', category: 'Script' },
  { name: 'Dancing Script', family: '"Dancing Script", cursive', category: 'Script' },
  { name: 'Lobster', family: '"Lobster", cursive', category: 'Script' },

  // Mono
  { name: 'JetBrains Mono', family: '"JetBrains Mono", monospace', category: 'Mono' },
  { name: 'Fira Code', family: '"Fira Code", monospace', category: 'Mono' },
  { name: 'IBM Plex Mono', family: '"IBM Plex Mono", monospace', category: 'Mono' },
];
