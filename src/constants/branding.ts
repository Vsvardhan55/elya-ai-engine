export const BRAND_NAME = 'ELYA AI';

export const BRAND_COLORS = {
  primaryCyan: '#08C7D6',
  primaryNavy: '#02023E',
  primaryGradient: 'linear-gradient(180deg, #08C7D6 0%, #02023E 100%)',
  backgroundPrimary: '#050A24',
  backgroundSecondary: '#0A1233',
  backgroundCard: '#101B3D',
  backgroundHover: '#17264D',
  textPrimary: '#FFFFFF',
  textSecondary: '#B8C6D9',
  borderColor: 'rgba(8, 199, 214, 0.20)',
  accentGlow: 'rgba(8, 199, 214, 0.25)',
} as const;

/**
 * Centralized official ELYA AI brand assets derived from the original uploaded
 * Namecheap logo (`public/assets/aistudio/default_6f65c58d.png`).
 */
export const BRAND_ASSETS = {
  /** Exact untouched copy of the original uploaded 1000x1000 RGBA PNG. */
  originalPng: '/assets/branding/elya-logo.png',
  /** Full stacked monochrome-white logo for dark sidebar, header, auth, and dashboard. */
  logoWhite: '/assets/branding/elya-logo-white.png',
  /** Full stacked logo with original cyan-to-navy diamond and white wordmark for dark screens. */
  logoColorDarkBg: '/assets/branding/elya-logo-dark.png',
  /** Isolated original cyan-to-navy diamond mark (512x512 RGBA). */
  markColor: '/assets/branding/elya-mark.png',
  /** Isolated monochrome-white diamond mark (512x512 RGBA). */
  markWhite: '/assets/branding/elya-mark-white.png',
  /** Isolated monochrome-white "Elya AI" wordmark (644x237 RGBA). */
  wordmarkWhite: '/assets/branding/elya-wordmark-white.png',
  /** Square browser favicon derived from the original diamond mark (128x128 RGBA). */
  favicon: '/assets/branding/favicon.png',
} as const;
