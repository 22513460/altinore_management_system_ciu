/**
 * Centralized Design Tokens for the ALTİNÖRE Restaurant Brand.
 * Light, warm, welcoming luxury theme:
 * - Primary Background: Warm Ivory (#FAF7F2)
 * - Header / Surface Base: Pure/Soft White (#FCFCFC / #FFFFFF)
 * - Golden Cream & Champagne: #F5EEDB, #EFE6D3, #FDFBF7
 * - Soft Beige Accent: #F2EBE0
 * - Dark Brown (Text & Outlines): #381907, #5A2E0B, #2C1406
 * - Amber Brown: #754825, #8C5325
 * - Main Gold (Actions & Highlights): #D99A2B, #C6871F, #E5A536
 * - Light Gold: #F7C64A
 * - Pale Gold: #FFE88A
 * - Font: Nunito Sans (soft, rounded, readable)
 */

export const ALTINORE_TOKENS = {
  colors: {
    primaryBackground: '#FAF7F2',
    headerBackground: '#FCFCFC',
    cardBackground: '#FFFFFF',
    darkBrown: '#5A2E0B',
    darkBrownText: '#381907',
    amberBrown: '#754825',
    mainGold: '#D99A2B',
    goldAccent: '#C6871F',
    lightGold: '#F7C64A',
    paleGold: '#FFE88A',
    goldenCream: '#F5EEDB',
    softChampagne: '#FDFBF7',
    softBeige: '#F2EBE0',
    white: '#FFFFFF',
  },
  surfaces: {
    appBackground: '#FAF7F2',
    header: '#FCFCFC',
    card: '#FFFFFF',
    cardWarm: '#FDFBF7',
    cardCream: '#F5EEDB',
    cardElevated: '#FFFFFF',
    input: '#FFFFFF',
    modalOverlay: 'rgba(56, 25, 7, 0.45)',
    borderSubtle: '#EBE3D5',
    borderMedium: 'rgba(217, 154, 43, 0.35)',
    borderStrong: '#D99A2B',
  },
  gradientGold: 'linear-gradient(90deg, #C6871F 0%, #D99A2B 40%, #E5A536 75%, #F7C64A 100%)',
  typography: {
    displayFont: "'Nunito Sans', 'Nunito', -apple-system, sans-serif",
    bodyFont: "'Nunito Sans', 'Nunito', -apple-system, sans-serif",
    monoFont: "'JetBrains Mono', monospace",
  },
} as const;

export type AltinoreTokens = typeof ALTINORE_TOKENS;
