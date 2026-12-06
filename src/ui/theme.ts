/**
 * Sejuk design tokens.
 *
 * The palette takes its cue from humid tropical air: a misty green-grey ground,
 * deep rainforest ink, and jade for anything the system does on your behalf.
 * The only loud colours are the seven steps of the ASHRAE thermal sensation
 * scale, which is the app's signature element.
 */
export const color = {
  mist: '#E4ECE8',
  paper: '#F5F9F7',
  ink: '#12302A',
  ink2: '#4B635C',
  ink3: '#83968F',
  line: '#CFDBD5',
  jade: '#1D6B54',
  jadeSoft: '#D3E7DD',
  white: '#FFFFFF',
  alert: '#A8452F',
  // ASHRAE seven-point scale, cold → hot
  scale: ['#2A5B8E', '#4A84B6', '#93BBD2', '#8EC4A4', '#EAC567', '#E0923C', '#C64F39'],
} as const;

export const font = {
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  displayMedium: 'BricolageGrotesque_500Medium',
  body: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodySemi: 'InstrumentSans_600SemiBold',
} as const;

/** Type scale (≈ 1.25 ratio from a 16 pt base). */
export const size = {
  micro: 12,
  small: 13,
  body: 16,
  lead: 18,
  h2: 22,
  h1: 30,
  hero: 72,
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

export function scaleColor(v: number): string {
  const i = Math.max(-3, Math.min(3, Math.round(v))) + 3;
  return color.scale[i];
}
